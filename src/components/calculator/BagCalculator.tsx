"use client";
import { openAssistant } from "@/lib/assistant";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as m from "motion/react-m";
import { AnimatePresence, useReducedMotion } from "motion/react";
import { BagIllustration, bagImage } from "./BagIllustration";
import { promoResult } from "@/lib/checkout/pricing";
import "@/styles/calculator.css";
import { z } from "zod";
import { Button, Field, Icon, SelectField, useDialog } from "@/components/ui";
import {
  bagPrice,
  defaultConfig,
  type CalculatorConfig,
} from "@/lib/pricing/calculator";
import { money } from "@/lib/money";
import { useCart } from "@/store/cart";
import { customProductName } from "@/lib/checkout/item-name";
const schema = z.object({
  width: z.number().min(5).max(150),
  length: z.number().min(5).max(150),
  quantity: z.number().int().min(100).max(9999900).multipleOf(100),
});
const opts = (v: string[][]) =>
  v.map(([value, label]) => ({ value: value!, label: label! }));
const valves = opts([
    ["none", "Без клапана"],
    ["with", "С клапаном"],
    ["adhesive", "Клапан + клеевой слой"],
  ]),
  colors = opts([
    ["transparent", "Прозрачный"],
    ["white", "Белый"],
    ["metallic", "Металлизированный"],
  ]);
export function BagCalculator({
  standalone = false,
}: {
  standalone?: boolean;
}) {
  const [cfg, set] = useState(defaultConfig),
    [quoted, setQuoted] = useState(defaultConfig);
  const { toast, open } = useDialog();
  const router = useRouter();
  const adding = useRef(false);
  const [lastAddition, setLastAddition] = useState("");
  const reduced = useReducedMotion();
  const change = (v: Partial<CalculatorConfig>) => set((c) => ({ ...c, ...v }));
  const checked = schema.safeParse(cfg),
    valid = checked.success;
  const code = cfg.promoCode?.trim().toUpperCase() ?? "";
  const key = [
    "custom",
    cfg.width,
    cfg.length,
    cfg.valve,
    cfg.density,
    cfg.color,
    code,
  ].join("-");
  const signature = key + ":" + cfg.quantity;
  const alreadyAdded = useCart((state) =>
    state.lines.some(
      (line) =>
        line.id === key &&
        (line.packs === cfg.quantity || lastAddition === signature),
    ),
  );
  const validPromo = !code || promoResult(code).valid;
  const pending = quoted !== cfg;
  useEffect(() => {
    const t = setTimeout(() => setQuoted(cfg), 200);
    return () => clearTimeout(t);
  }, [cfg]);
  const amount = bagPrice(quoted),
    next = [1000, 5000, 15000].find((v) => v > quoted.quantity);
  const displayPrice =
    valid && validPromo && Number.isFinite(amount) ? money(amount) : "—";
  const field = (k: "width" | "length" | "quantity", label: string) => {
    const invalid = !schema.shape[k].safeParse(cfg[k]).success;
    return (
      <Field
        label={label}
        error={
          invalid
            ? k === "quantity"
              ? "От 100 шт., шаг 100"
              : "От 5 до 150 см"
            : undefined
        }
        type="number"
        inputMode={k === "quantity" ? "numeric" : "decimal"}
        min={k === "quantity" ? 100 : 5}
        max={k === "quantity" ? 9999900 : 150}
        step={k === "quantity" ? 100 : 1}
        value={Number.isNaN(cfg[k]) ? "" : cfg[k]}
        onChange={(e) => change({ [k]: e.target.valueAsNumber })}
      />
    );
  };
  async function add() {
    if (!valid || !validPromo || pending || adding.current) return;
    if (alreadyAdded) {
      router.push("/cart");
      return;
    }
    adding.current = true;
    const c = { ...cfg, promoCode: code };
    const name = customProductName(c);
    try {
      await useCart.getState().add(
        {
          id: key,
          productId: "custom",
          variantId: key,
          article: "PAD-CUSTOM",
          name,
          image: bagImage(c.valve, c.color),
          externalId1C: null,
          variantExternalId1C: null,
          packQty: 1,
          packs: c.quantity,
          unit: "шт",
          pricePerUnit: amount,
          custom: c,
        },
        c.quantity,
      );
      setLastAddition(signature);
      toast("Товар добавлен в корзину");
    } finally {
      adding.current = false;
    }
  }
  const Title = standalone ? "h1" : "h2";
  return (
    <section className="calculator surface">
      <Title className="calc-title">Калькулятор пакетов ВПП</Title>
      <BagIllustration
        width={quoted.width}
        length={quoted.length}
        valve={cfg.valve}
        color={cfg.color}
      />
      <div className="calc-fields">
        <div className="two-fields">
          {field("width", "Ширина, см")}
          {field("length", "Длина, см")}
          <SelectField
            label="Клеевой клапан"
            options={valves}
            value={cfg.valve}
            onChange={(v) => change({ valve: v as CalculatorConfig["valve"] })}
          />
          <SelectField
            label="Плотность, г/м²"
            options={opts([
              ["35", "35 г/м²"],
              ["50", "50 г/м²"],
              ["75", "75 г/м²"],
            ])}
            value={String(cfg.density)}
            onChange={(v) =>
              change({ density: Number(v) as CalculatorConfig["density"] })
            }
          />
          {field("quantity", "Тираж, шт.")}
          <SelectField
            label="Цвет"
            options={colors}
            value={cfg.color}
            onChange={(v) => change({ color: v as CalculatorConfig["color"] })}
          />
        </div>
        <Field
          label="Промокод"
          value={cfg.promoCode ?? ""}
          autoCapitalize="characters"
          error={!validPromo ? "Промокод не найден или истёк" : undefined}
          onChange={(e) => change({ promoCode: e.target.value })}
        />
        <div className="calc-result" aria-live="polite">
          <strong>
            <span className="calc-price">
              <span className="sr-only">{displayPrice}</span>
              <AnimatePresence initial={false}>
                <m.span
                  key={displayPrice}
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.15 }}
                >
                  {displayPrice}
                </m.span>
              </AnimatePresence>
            </span>{" "}
            <small>/ шт.</small>
          </strong>
          {next && valid && validPromo && (
            <p>
              <Icon name="info" size={16} /> При заказе{" "}
              {next.toLocaleString("ru-RU")} шт. стоимость будет{" "}
              {money(bagPrice({ ...quoted, quantity: next }))}/шт.
            </p>
          )}
        </div>
        <div className="calc-actions">
          <Button onClick={add} disabled={!valid || !validPromo || pending}>
            {alreadyAdded ? "Перейти в корзину" : "Добавить в корзину"}
          </Button>
          <Button
            tone="secondary"
            onClick={() =>
              openAssistant(
                {
                  source: "calculator",
                  config: { ...cfg, promoCode: cfg.promoCode ?? "" },
                },
                () => open("lead", "Помощь с подбором"),
              )
            }
          >
            Помощь с подбором
          </Button>
        </div>
      </div>
    </section>
  );
}
