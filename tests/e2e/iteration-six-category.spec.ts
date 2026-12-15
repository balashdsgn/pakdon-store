import { expect, test } from "@playwright/test";
import { go } from "./iteration-helpers";
import { isPageAvailable } from "../../src/lib/page-availability";
import categories from "../../src/data/mock/categories.json";

for (const width of [360, 390, 430]) {
  test(`параметры обложек остаются в одном ряду при ширине ${width}`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Параметры телефона");
    await page.setViewportSize({ width, height: 844 });
    for (const { slug, hero } of categories.filter(
      (c) => c.hero.specs.length,
    )) {
      await go(page, "/catalog/" + slug);
      const stats = page.locator(".category-hero dl");
      await expect(stats.locator(".stat")).toHaveCount(hero.specs.length);
      const { offsets, edgeGaps, lines } = await stats.evaluate(async (el) => {
        await document.fonts.ready;
        const cells = Array.from(el.children, (c) => c.getBoundingClientRect());
        const row = el.getBoundingClientRect();
        return {
          offsets: cells.map((b) => Math.abs(b.top - row.top)),
          edgeGaps: [
            cells[0]!.left - row.left,
            row.right - cells.at(-1)!.right,
          ],
          lines: Array.from(el.querySelectorAll("dt,dd"), (label) => {
            const range = document.createRange();
            range.selectNodeContents(label);
            return [...range.getClientRects()].filter((r) => r.width > 0)
              .length;
          }),
        };
      });
      expect(
        Math.max(...offsets, ...edgeGaps.map(Math.abs)),
        slug,
      ).toBeLessThan(1);
      expect(Math.max(...lines), slug).toBeLessThanOrEqual(2);
      if (slug === "teploizolyaciya")
        await expect(stats).not.toContainText(/площад/i);
    }
  });
}

test("видимые крошки ближе к контенту, чем к шапке", async ({
  page,
  isMobile,
}) => {
  const width = isMobile ? 390 : 1440;
  await page.setViewportSize({ width, height: 850 });
  for (const url of [
    "/catalog",
    "/catalog/paket-vpp",
    "/articles",
    "/articles/kak-vybrat-razmer-puzyrchatogo-paketa",
    "/cart",
    "/privacy",
    "/offer",
    "/personal-data",
    "/about",
    "/calculator",
    "/wholesale",
    "/search",
  ].filter(isPageAvailable)) {
    await go(page, url);
    if (url === "/cart" && isMobile) {
      await expect(page.locator(".ck-sheet .crumbs")).toBeHidden();
      await expect(page.locator(".ck-sheet-heading h1")).toHaveText("Оформление заказа");
      continue;
    }
    const gaps = await page.locator(".crumbs").evaluate((el) => {
      const header = document
        .querySelector(".site-head")!
        .getBoundingClientRect();
      const crumb = el.getBoundingClientRect();
      let next = el.nextElementSibling;
      while (
        next &&
        (next.getBoundingClientRect().height <= 1 ||
          getComputedStyle(next).position === "absolute")
      )
        next = next.nextElementSibling;
      if (!next) throw new Error("Не найден контент после крошек");
      return {
        above: crumb.top - header.bottom,
        below: next.getBoundingClientRect().top - crumb.bottom,
      };
    });
    expect(gaps.above, url).toBeCloseTo(24, 0);
    expect(gaps.below, url).toBeCloseTo(isMobile ? 12 : 16, 0);
    expect(gaps.below, url).toBeLessThan(gaps.above);
  }
});
