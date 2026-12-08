import { expect, test, type Locator } from "@playwright/test";
import { go } from "./iteration-helpers";

async function position(element: Locator) {
  await expect(element).toBeVisible();
  return element.evaluate((el) => {
    const { left, top } = el.getBoundingClientRect();
    return { left, top };
  });
}
async function expectAligned(first: Locator, second: Locator) {
  const [a, b] = await Promise.all([position(first), position(second)]);
  expect(Math.abs(a.left - b.left)).toBeLessThanOrEqual(1);
}

test("ссылки и реквизиты футера следуют колонкам макета", async ({
  page,
  isMobile,
}) => {
  const widths = isMobile ? [390] : [1200, 1440, 2560];
  for (const width of widths) {
    await page.setViewportSize({ width, height: isMobile ? 844 : 900 });
    await go(page, "/");
    await page.evaluate(() => document.fonts.ready);
    const footer = page.getByRole("contentinfo");
    const privacy = footer.getByRole("link", {
      name: "Политика конфиденциальности",
    });
    const data = footer.getByRole("link", {
      name: "Обработка персональных данных",
    });
    const inn = footer.getByText(/^ИНН\s+[\d\s]+$/);
    const ogrn = footer.getByText(/^ОГРН\s+[\d\s]+$/);
    if (isMobile) {
      const coordinates = await Promise.all([
        position(privacy),
        position(data),
        position(inn),
        position(ogrn),
      ] as const);
      for (let i = 1; i < coordinates.length; i++) {
        expect(
          Math.abs(coordinates[i]!.left - coordinates[0].left),
        ).toBeLessThanOrEqual(1);
        expect(coordinates[i]!.top).toBeGreaterThan(coordinates[i - 1]!.top);
      }
    } else {
      const address = (city: string) =>
        footer
          .locator("section")
          .filter({
            has: footer.page().getByText(city, { exact: true }),
          })
          .getByText("Адрес", { exact: true });
      const schedule = footer.getByText("Режим работы", { exact: true });
      await expectAligned(privacy, address("Ростов-на-Дону"));
      await expectAligned(data, address("Краснодар"));
      await expectAligned(inn, schedule);
      await expectAligned(ogrn, schedule);
    }
  }
});
