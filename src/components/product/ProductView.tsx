"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Price } from "@/components/ui/Price";
import { VariantValue } from "./VariantValue";
import { Popover } from "radix-ui";
import type {
  Product,
  ProductVariant,
  PriceTier,
  PackUnit,
} from "@/lib/api/types";
import { formatPack, formatPriceUnit } from "@/lib/format/pack";
import { money } from "@/lib/money";
import {
  matchingOption,
  productItem,
  selectVariant,
} from "@/lib/catalog/variant";
import { toCartLine } from "@/lib/pricing/cart-line";
import { lineUnitPrice } from "@/lib/pricing/calculator";
import { useCart } from "@/store/cart";
import { Icon, Button, BottomBar, useDialog, Stepper } from "@/components/ui";
import { ProductGallery } from "./ProductGallery";
import { ProductSpecs } from "./ProductSpecs";
import { typo } from "@/lib/format/typo";

function TierTags({
  tiers,
  qty,
  unit,
}: {
  tiers: PriceTier[];
  qty: number;
  unit: PackUnit;
}) {
  const units =
    unit === "кор." ? "коробок" : unit === "рул." ? "рулонов" : "упаковок";
  return (
    <div className="product-tier-tags">
      {tiers.map((t) => (
        <Popover.Root key={t.minPacks}>
          <Popover.Trigger
            type="button"
            className={`badge ${t.tone}`}
            data-active={qty >= t.minPacks}
            aria-label={`${typo(t.label)} · скидка ${t.discountPercent}%`}
          >
            <Icon name={t.tone === "purple" ? "percent" : "thumb-up"} size={20} />
            {typo(t.label)}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              className="product-tier-tip"
              sideOffset={7}
              collisionPadding={14}
            >
              {typo(
                `−${t.discountPercent}% при заказе от ${t.minPacks} ${units}`,
              )}
              <Popover.Arrow />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      ))}
    </div>
  );
}
function VariantLocation({
  product,
  onChange,
}: {
  product: Product;
  onChange: (v: ProductVariant) => void;
}) {
  const params = useSearchParams();
  useEffect(() => {
    if (params) onChange(selectVariant(product, params));
  }, [product, params, onChange]);
  return null;
}
export function ProductView({
  product: p,
  initialVariantId,
  active = true,
  syncLocation = true,
}: {
  product: Product;
  initialVariantId: string;
  active?: boolean;
  syncLocation?: boolean;
}) {
  const [v, setVariant] = useState(
    () =>
      p.variants.find((item) => item.id === initialVariantId) ?? p.variants[0]!,
  );
  const pick = useCallback(
    (target: ProductVariant) => {
      setVariant(target);
      window.history.replaceState(null, "", productItem(p, target).href);
    },
    [p],
  );
  const { toast, open, setProductCategory } = useDialog();
  const qty = useCart((s) => s.lines.find((x) => x.id === v.id)?.packs ?? 0);
  const item = productItem(p, v),
    line = toCartLine(item),
    packLabel = formatPack(item);
  const unitPrice = lineUnitPrice(v.pricePerUnit, qty, p.priceTiers),
    packPrice = money(unitPrice * v.packQty, 0);
  useEffect(() => {
    if (!active) return;
    setProductCategory(p.categoryId);
    return () => setProductCategory(null);
  }, [active, p.categoryId, setProductCategory]);
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: item.name, url: location.href });
      } else {
        await navigator.clipboard.writeText(location.href);
        toast("Ссылка скопирована");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        toast("Скопируйте ссылку из адресной строки");
    }
  }
  async function change(n: number) {
    const cart = useCart.getState(),
      idx = cart.lines.findIndex((x) => x.id === v.id),
      current = cart.lines[idx];
    if (!current) {
      if (n < 1) return;
      // The buy bar turns into a counter; no toast over the controls.
      await cart.add(line, n);
      return;
    }
    await cart.setQuantity(v.id, n);
    if (n === 0)
      toast("Товар удалён", {
        action: {
          label: "Отменить",
          onClick: () => {
            void useCart.getState().restore(current, idx);
          },
        },
      });
  }
  const requestOrder = () => open("lead", `Под заказ · ${v.name}`);
  const onLimit = () =>
    toast("Максимум 9 999 упаковок. Для большего объёма оставьте заявку.", {
      action: {
        label: "Оставить заявку",
        onClick: () => open("lead", `Крупный заказ · ${v.name}`),
      },
    });
  const controls = () =>
    !v.available ? (
      <Button tone="secondary" onClick={requestOrder}>
        Под заказ
      </Button>
    ) : qty > 0 ? (
      <Stepper
        variant="line"
        editable
        max={9999}
        value={qty}
        label={p.packUnitLabel}
        onChange={change}
        onLimit={onLimit}
      />
    ) : (
      <Button onClick={() => change(1)}>Добавить в корзину</Button>
    );
  return (
    <div className="product-page">
      <Suspense fallback={null}>
        {active && syncLocation && (
          <VariantLocation product={p} onChange={setVariant} />
        )}
      </Suspense>
      <div className="product-panel">
        <ProductGallery item={item} share={share} />
        <div className="product-info">
          <VariantValue version={v.id} className="product-heading">
            <h1>{typo(v.name)}</h1>
            {packLabel && <p>{packLabel}</p>}
          </VariantValue>
          <div className="product-pricing">
            <VariantValue version={v.id + ":" + unitPrice}>
              <Price
                className="detail-price"
                value={unitPrice}
                old={v.oldPricePerUnit}
                unit={formatPriceUnit(p.unit)}
              />
            </VariantValue>
            <TierTags tiers={p.priceTiers} qty={qty} unit={p.packUnitLabel} />
          </div>
          <div className="detail-actions">
            <div className="buy-action">{controls()}</div>
            <button
              type="button"
              className="icon-btn"
              onClick={share}
              aria-label="Поделиться товаром"
            >
              <Icon name="share" />
            </button>
          </div>
          <div className="variants">
            {p.variantAxes.map(
              (axis, ai) =>
                axis.values.length > 1 && (
                  <fieldset key={axis.code}>
                    <legend>{axis.label}</legend>
                    <div className="segments">
                      {axis.values.map((o) => {
                        const target = matchingOption(p, v, ai, o.value);
                        return (
                          <button
                            key={o.value}
                            type="button"
                            className="segment"
                            disabled={!target}
                            aria-pressed={v.options[axis.code] === o.value}
                            onClick={() => {
                              if (target && target.id !== v.id) pick(target);
                            }}
                          >
                            {typo(o.label)}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ),
            )}
          </div>
          <ProductSpecs product={p} variant={v} />
        </div>
      </div>
      <BottomBar className="product-bottom">
        <div className="product-buy-bar" data-filled={qty > 0}>
          <div className="bar-add" inert={qty > 0} aria-hidden={qty > 0}>
            <button
              type="button"
              onClick={() => (v.available ? change(1) : requestOrder())}
            >
              {v.available ? "Добавить в корзину" : "Под заказ"}
            </button>
          </div>
          <div className="bar-count" inert={!qty} aria-hidden={!qty}>
            <Stepper
              key={qty > 0 ? "filled" : "empty"}
              variant="bar"
              light
              max={999}
              value={qty || 1}
              onChange={change}
              label={p.packUnitLabel}
            />
          </div>
          <small aria-hidden="true">
            {packPrice} / {p.packUnitLabel}
          </small>
        </div>
      </BottomBar>
    </div>
  );
}
