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
/** Kopecks are shown only when they are not zero: 4,99 ₽ but 1 320 ₽. */
export const money = (value: number, decimals: 0 | 2 = 2) =>
  (decimals === 0 || Math.round(value * 100) % 100 === 0
    ? roundCurrency
    : currency
  ).format(value);
export const formatMoney = money;
export const formatNumber = (value: number) => numbers.format(value);
type Forms = readonly [one: string, few: string, many: string];
export function plural(count: number, forms: Forms): string;
export function plural(
  count: number,
  one: string,
  few: string,
  many: string,
): string;
export function plural(
  count: number,
  ...args: [Forms] | [string, string, string]
): string {
  const [one, few, many] = args.length === 1 ? args[0] : args;
  const form = rules.select(Math.abs(count));
  return form === "one" ? one : form === "few" ? few : many;
}
export function phoneHref(value: string) {
  return `tel:+${value.replace(/\D/g, "")}`;
}
