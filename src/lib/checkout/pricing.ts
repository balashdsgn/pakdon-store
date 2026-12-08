import type { DeliveryMethod } from "../schemas/checkout";
import { lineUnitPrice } from "../pricing/calculator";

export interface PromoResult {
  valid: boolean;
  code: string;
  discountPercent: number;
  freeShipping: boolean;
  message: string;
}
export interface BillableLine {
  custom?: { promoCode?: string };
  pricePerUnit: number;
  packQty: number;
  packs: number;
  priceTiers?: ReadonlyArray<{ minPacks: number; discountPercent: number }>;
}
const discounts: Record<string, number> = { PAK10: 10, START5: 5, FREESHIP: 0 };
export function promoResult(input: string): PromoResult {
  const code = input.trim().toUpperCase();
  const valid = Object.hasOwn(discounts, code);
  const discountPercent = discounts[code] ?? 0;
  const freeShipping = code === "FREESHIP";
  return {
    valid,
    code,
    discountPercent,
    freeShipping,
    message: !valid
      ? "Промокод не найден или истёк"
      : freeShipping
        ? "Бесплатная доставка по промокоду"
        : `Скидка ${discountPercent}% применена`,
  };
}
export function linePrices(line: BillableLine) {
  // DEMO: финальный расчёт на сервере
  const unit = Math.round(
    100 *
      lineUnitPrice(line.pricePerUnit, line.packs, [
        ...(line.priceTiers ?? []),
      ]),
  );
  const listCents =
    Math.round(line.pricePerUnit * 100) * line.packQty * line.packs;
  const cents = unit * line.packQty * line.packs;
  return {
    unitPrice: unit / 100,
    total: cents / 100,
    cents,
    listCents,
    tierDiscount: (listCents - cents) / 100,
  };
}
interface DeliveryContext {
  freePoint?: boolean;
  address?: string;
}
export function localCourierCity(address: string) {
  const parts = address
    .toLocaleLowerCase("ru")
    .replace(/[‐‑‒–—−]/g, "-")
    .replace(/\s*-\s*/g, "-")
    .split(/[,;]+/);
  for (const part of parts) {
    const text = part
      .trim()
      .replace(/^\d{6}(?:\s+|$)/, "")
      .trim();
    if (
      !text ||
      /^(?:рф|россия|российская федерация)$/.test(text) ||
      /(?:^|\s)(?:край|область|обл\.?)$/.test(text)
    )
      continue;
    return /^(?:(?:город|г\.?)\s*)?(?:ростов-на-дону|краснодар)(?:$|\s+(?:ул(?:ица|\.)?|просп(?:ект|\.)?|пер(?:еулок|\.)?|шоссе|бульвар|наб(?:ережная|\.)?|площадь)(?:\s|$))/.test(
      text,
    );
  }
  return false;
}
export function cartTotals(
  lines: BillableLine[],
  method: DeliveryMethod,
  offer: PromoResult | null,
  destination: DeliveryContext = {},
) {
  // DEMO: финальный расчёт на сервере
  let cents = 0,
    eligibleCents = 0;
  let freeShipping = offer?.valid === true && offer.freeShipping;
  for (const line of lines) {
    const value = linePrices(line).cents;
    const embedded = line.custom?.promoCode
      ? promoResult(line.custom.promoCode)
      : null;
    cents += value;
    if (!embedded?.discountPercent) eligibleCents += value;
    if (embedded?.freeShipping) freeShipping = true;
  }
  const discount = Math.round(
    (eligibleCents * (offer?.valid ? offer.discountPercent : 0)) / 100,
  );
  const localThreshold =
    method === "courier" &&
    cents - discount >= 1_000_000 &&
    localCourierCity(destination.address ?? "");
  const delivery =
    freeShipping ||
    method === "factory_pickup" ||
    (method === "pickup_point" && destination.freePoint) ||
    localThreshold
      ? 0
      : null;
  return {
    subtotal: cents / 100,
    discount: discount / 100,
    delivery,
    total: (cents - discount) / 100,
  };
}
