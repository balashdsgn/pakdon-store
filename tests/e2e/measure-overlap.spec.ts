import { expect, test } from "@playwright/test";
import categories from "../../src/data/mock/categories.json";

/**
 * On phones the product title is laid over the main photo. No dimension
 * line, tick, value or caption of the photo may sit under that title.
 * Turned on by FIXES_04.md, item 1 — remove `fixme`
 * once measure-schemas.json is updated.
 */
test.fixme(true, "Включить после правки схем размеров (ТЗ 04, пункт 1)");
test.skip(
  ({ isMobile }) => !isMobile,
  "Название поверх фото — только на телефоне",
);

const slugs = (
  (Array.isArray(categories)
    ? categories
    : (categories as { categories: { slug: string }[] }).categories) as {
    slug: string;
  }[]
).map((c) => c.slug);

for (const [width, height] of [
  [360, 740],
  [390, 844],
  [430, 932],
] as const)
  test(`размеры на фото не уходят под название товара, ${width}×${height}`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    const links = new Set<string>();
    for (const slug of slugs) {
      await page.goto(`/catalog/${slug}`);
      for (const href of await page
        .locator('.product-card a[href^="/product/"]')
        .evaluateAll((as) => as.map((a) => a.getAttribute("href")!)))
        links.add(href);
    }
    expect(links.size).toBeGreaterThan(0);
    const collisions: string[] = [];
    for (const href of links) {
      await page.goto(href);
      const hits = await page.evaluate(() => {
        const head = document.querySelector(".gallery-product-heading");
        const svg = document.querySelector(".main-photo svg");
        if (!head || !svg) return [];
        const boxes = [...head.querySelectorAll("[role=heading], p")].map((e) =>
          e.getBoundingClientRect(),
        );
        return [...svg.children].flatMap((g) => {
          const r = g.getBoundingClientRect();
          return boxes.some(
            (b) =>
              Math.min(b.right, r.right) - Math.max(b.left, r.left) > 0 &&
              Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top) > 0,
          )
            ? [g.textContent ?? ""]
            : [];
        });
      });
      if (hits.length) collisions.push(`${href}: ${hits.join(", ")}`);
    }
    expect(collisions).toEqual([]);
  });
