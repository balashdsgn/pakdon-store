import { expect, test, type Locator } from "@playwright/test";
import { go } from "./iteration-helpers";

async function box(element: Locator) {
  await expect(element).toBeVisible();
  return (await element.boundingBox())!;
}

test("подвал сохраняет сетку макета и не перекрывается боковым меню", async ({
  page,
  isMobile,
}) => {
  const widths = isMobile ? [360, 390, 430] : [1200, 1440, 2560];
  await go(page, "/");
  const footer = page.getByRole("contentinfo");
  for (const width of widths) {
    await page.setViewportSize({ width, height: isMobile ? 844 : 900 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    const frame = await box(footer);
    expect(frame.x).toBe(0);
    expect(frame.width).toBeCloseTo(width, 0);
    const logo = await box(footer.locator(".footer-brand"));
    const city = footer.locator(".rating");
    const first = await box(city.first());
    const second = await box(city.last());
    const mail = await box(footer.getByText("Сотрудничество", { exact: true }));
    const hours = await box(footer.getByText("Режим работы", { exact: true }));
    const legal = await Promise.all([
      box(footer.getByRole("link", { name: "Политика конфиденциальности" })),
      box(footer.getByRole("link", { name: "Обработка персональных данных" })),
      box(footer.getByText(/^ИНН\s+[\d\s]+$/)),
      box(footer.getByText(/^ОГРН\s+[\d\s]+$/)),
    ]);
    if (isMobile) {
      expect(first.y).toBeLessThan(second.y);
      expect(second.y).toBeLessThan(mail.y);
      expect(mail.y).toBeCloseTo(hours.y, 0);
      expect(mail.x).toBeLessThan(hours.x);
      expect(hours.y).toBeLessThan(logo.y);
      expect(logo.y).toBeLessThan(legal[0].y);
      for (const [i, line] of legal.entries()) {
        expect(line.x).toBeCloseTo(first.x, 0);
        if (i) expect(line.y).toBeGreaterThan(legal[i - 1]!.y);
      }
      if (width === 390) {
        expect(Math.round(logo.width)).toBe(358);
        expect(Math.round(logo.y - frame.y)).toBe(561);
        expect(Math.round(legal[0].y - frame.y)).toBe(652);
      }
    } else {
      const side = page.locator(".side .nav-card");
      const menuGap = async () => {
        const nav = await box(side);
        return (await box(footer)).y - nav.y - nav.height;
      };
      await expect.poll(menuGap).toBeGreaterThan(0);
      expect(logo.y).toBeCloseTo(first.y, 0);
      expect(legal[0].x).toBeCloseTo(first.x, 0);
      for (const item of legal) expect(item.y).toBeCloseTo(legal[0].y, 0);
      if (width === 1440) {
        expect(Math.round(frame.height)).toBe(327);
        expect([logo, first, second, mail].map((r) => Math.round(r.x))).toEqual(
          [24, 378, 732, 1086],
        );
        expect(legal.map((r) => Math.round(r.x))).toEqual([
          378, 634, 903, 1089,
        ]);
        await page.setViewportSize({ width, height: 400 });
        await page.evaluate(() =>
          window.scrollTo(0, document.documentElement.scrollHeight),
        );
        await expect(page.locator(".footer-brand")).toBeInViewport();
        await expect.poll(menuGap).toBeGreaterThan(0);
        await page.locator(".footer-brand").click({ trial: true });
      }
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    ).toBeLessThanOrEqual(1);
  }
});
