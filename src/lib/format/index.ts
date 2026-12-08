/** Russian currency output uses nonbreaking grouping and a nonbreaking gap before ₽. */
const currency = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const roundCurrency = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});
const numbers = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const rules = new Intl.PluralRules("ru-RU");
export const money = (value: number, decimals: 0 | 2 = 2) =>
  (decimals === 0 ? roundCurrency : currency).format(value);
export const formatMoney = money;
export const formatNumber = (value: number) => numbers.format(value);
export function plural(
  count: number,
  one: string,
  few: string,
  many: string,
): string {
  const form = rules.select(Math.abs(count));
  return form === "one" ? one : form === "few" ? few : many;
}
export function phoneHref(value: string) {
  return `tel:+${value.replace(/\D/g, "")}`;
}
