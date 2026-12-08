import type { DeliveryMethod } from '../schemas/checkout';

export interface PromoResult {
  valid: boolean;
  code: string;
  discountPercent: number;
  freeShipping: boolean;
  message: string;
}
export interface BillableLine {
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
  const freeShipping = code === 'FREESHIP';
  return {
    valid,
    code,
    discountPercent,
    freeShipping,
    message: !valid
      ? 'Промокод не найден или истёк'
      : freeShipping
        ? 'Бесплатная доставка по промокоду'
        : `Скидка ${discountPercent}% применена`,
  };
}
export function linePrices(line: BillableLine) {
  // DEMO: финальный расчёт на сервере
  const tier = Math.max(
    0,
    ...(line.priceTiers ?? [])
      .filter((rule) => line.packs >= rule.minPacks)
      .map((rule) => rule.discountPercent),
  );
  const unit = Math.round((line.pricePerUnit * 100 * (100 - tier)) / 100);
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
export function cartTotals(
  lines: BillableLine[],
  method: DeliveryMethod,
  offer: PromoResult | null,
  freePoint = false,
) {
  // DEMO: финальный расчёт на сервере
  const cents = lines.reduce((sum, line) => sum + linePrices(line).cents, 0);
  const discount = Math.round(
    (cents * (offer?.valid ? offer.discountPercent : 0)) / 100,
  );
  const delivery =
    offer?.freeShipping ||
    method === 'factory_pickup' ||
    (method === 'pickup_point' && freePoint) ||
    (method === 'courier' && cents - discount >= 1_000_000)
      ? 0
      : null;
  return {
    subtotal: cents / 100,
    discount: discount / 100,
    delivery,
    total: (cents - discount) / 100,
  };
}
