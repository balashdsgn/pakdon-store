const decimal = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const whole = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
/** Kopecks are shown only when they are not zero: 4,99 ₽ but 1 320 ₽. */
export function money(value: number, decimals = 2) {
  const round = decimals === 0 || Math.round(value * 100) % 100 === 0;
  return (round ? whole : decimal).format(value) + "\u00a0₽";
}
export function plural(n: number, forms: readonly [string, string, string]) {
  const k = Math.abs(n) % 100;
  return k > 10 && k < 20
    ? forms[2]
    : k % 10 === 1
      ? forms[0]
      : k % 10 >= 2 && k % 10 <= 4
        ? forms[1]
        : forms[2];
}
