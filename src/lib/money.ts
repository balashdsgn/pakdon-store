const decimal = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const whole = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
export function money(value: number, decimals = 2) {
  return (decimals === 0 ? whole : decimal).format(value) + "\u00a0₽";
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
