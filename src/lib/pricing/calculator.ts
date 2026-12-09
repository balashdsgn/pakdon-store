import { promoDiscounts } from "./promo";

export type CalculatorConfig = {
  width: number;
  length: number;
  valve: "none" | "with" | "adhesive";
  density: 35 | 50 | 75;
  quantity: number;
  color: "transparent" | "white" | "metallic";
  promoCode?: string;
};
export const defaultConfig: CalculatorConfig = {
  width: 15,
  length: 20,
  valve: "adhesive",
  density: 50,
  quantity: 1000,
  color: "transparent",
};
export function bagPrice(c: CalculatorConfig) {
  // DEMO: финальный расчёт на сервере
  const area =
    (c.width * c.length * 2) / 10000 +
    (c.valve === "none" ? 0 : (c.width * 0.05) / 100);
  const rate = { 35: 7.7, 50: 10.5, 75: 15.2 }[c.density];
  const color = { transparent: 1, white: 1.08, metallic: 1.25 }[c.color];
  const volume =
    c.quantity < 1000
      ? 1.6
      : c.quantity < 5000
        ? 1.25
        : c.quantity < 15000
          ? 1
          : 0.85;
  const promo = c.promoCode?.trim().toUpperCase();
  const discount =
    1 -
    (promo && Object.hasOwn(promoDiscounts, promo)
      ? promoDiscounts[promo]! / 100
      : 0);
  return Math.max(
    1.8,
    Math.round(
      area *
        rate *
        (c.valve === "adhesive" ? 1.12 : 1) *
        color *
        volume *
        4 *
        discount *
        100,
    ) / 100,
  );
}
export function lineUnitPrice(
  unit: number,
  packs: number,
  tiers: { minPacks: number; discountPercent: number }[] = [],
) {
  // DEMO: финальный расчёт на сервере
  const discount = tiers.reduce(
    (d, t) => (packs >= t.minPacks ? Math.max(d, t.discountPercent) : d),
    0,
  );
  return Math.round(unit * (100 - discount)) / 100;
}
