"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { z } from "zod";
import { Button, Icon, SelectField, useDialog } from "@/components/ui";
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
    ["adhesive", "С клапаном + клеевой слой"],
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
  const change = (v: Partial<CalculatorConfig>) => set((c) => ({ ...c, ...v }));
  const checked = schema.safeParse(cfg),
    valid = checked.success;
  const code = cfg.promoCode?.trim().toUpperCase() ?? "";
  const validPromo = !code || ["START5", "PAK10", "FREESHIP"].includes(code);
  const pending = quoted !== cfg;
  useEffect(() => {
    if (!valid || !validPromo) return;
    const t = setTimeout(() => setQuoted(cfg), 200);
    return () => clearTimeout(t);
  }, [cfg, valid, validPromo]);
  const amount = bagPrice(quoted),
    next = [1000, 5000, 15000].find((v) => v > quoted.quantity);
  const field = (k: "width" | "length" | "quantity", label: string) => {
    const invalid = !schema.shape[k].safeParse(cfg[k]).success;
    return (
      <div>
        <label className="field">
          <small>{label}</small>
          <input
            aria-invalid={invalid}
            aria-describedby={invalid ? "calc-" + k : undefined}
            type="number"
            min={k === "quantity" ? 100 : 5}
            max={k === "quantity" ? 9999900 : 150}
            step={k === "quantity" ? 100 : 1}
            value={Number.isNaN(cfg[k]) ? "" : cfg[k]}
            onChange={(e) => change({ [k]: e.target.valueAsNumber })}
          />
        </label>
        {invalid && (
          <p className="err" id={"calc-" + k}>
            {k === "quantity" ? "От 100 шт., шаг 100" : "От 5 до 150 см"}
          </p>
        )}
      </div>
    );
  };
  async function add() {
    if (!valid || !validPromo || pending) return;
    const c = { ...cfg, promoCode: code };
    const key = [
      "custom",
      c.width,
      c.length,
      c.valve,
      c.density,
      c.color,
      code,
    ].join("-");
    const name = customProductName(c);
    await useCart
      .getState()
      .add(
        {
          id: key,
          productId: "custom",
          variantId: key,
          article: "PAD-CUSTOM",
          name,
          image: "/images/calculator/bag.webp",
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
    toast("Товар добавлен в корзину");
  }
  const Title = standalone ? "h1" : "h2";
  return (
    <section className="calculator surface">
      <div className="calc-fields">
        <Title>Калькулятор пакетов ВПП</Title>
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
              ["35", "35"],
              ["50", "50"],
              ["75", "75"],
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
        <label className="field">
          <small>Промокод</small>
          <input
            value={cfg.promoCode ?? ""}
            aria-invalid={!validPromo}
            placeholder="Введите промокод"
            onChange={(e) => change({ promoCode: e.target.value })}
          />
        </label>
        {!validPromo && <p className="err">Промокод не найден или истёк</p>}
        <div className="calc-result" aria-live="polite">
          <strong>
            {valid && validPromo ? money(amount) : "—"} <small>/ шт.</small>
          </strong>
          {next && valid && validPromo && (
            <p>
              <Icon name="info" size={16} /> При заказе{" "}
              {next.toLocaleString("ru-RU")} шт. стоимость будет{" "}
              {money(bagPrice({ ...quoted, quantity: next }))}/шт.
            </p>
          )}
        </div>
        <div className="two-fields">
          <Button onClick={add} disabled={!valid || !validPromo || pending}>
            Добавить в корзину
          </Button>
          <Button
            tone="secondary"
            onClick={() => open("lead", "Помощь с подбором")}
          >
            Помощь с подбором
          </Button>
        </div>
      </div>
      <div
        className="calc-art"
        role="img"
        aria-label={
          "Размер пакета " + cfg.width + " на " + cfg.length + " сантиметров"
        }
      >
        <Image
          src="/images/calculator/bag.webp"
          alt=""
          width={388}
          height={485}
          sizes="(max-width:767px) 75vw,32vw"
          style={{
            transform: `scale(${Math.min(1.05, Math.max(0.65, cfg.width / cfg.length || 1))},1)`,
          }}
        />
        {cfg.valve !== "none" && <small>Клеевой слой</small>}
        <span className="measure-y">{cfg.length || "—"} см</span>
        <span className="measure-x">{cfg.width || "—"} см</span>
      </div>
    </section>
  );
}
