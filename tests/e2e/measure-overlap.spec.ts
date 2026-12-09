import { expect, test } from "@playwright/test";
import products from "../../src/data/mock/products.json";

test.skip(
  ({ isMobile }) => !isMobile,
  "Название поверх фото — только на телефоне",
);

const variants = products.flatMap((product) =>
  product.variants.map((variant) => ({
    url: `/product/${product.slug}?v=${encodeURIComponent(variant.id)}`,
    measured: Object.values(variant.measurements).some((value) => /\d/.test(value)),
  })),
);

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
    const collisions: string[] = [];
    for (const { url, measured } of variants) {
      await page.goto(url, { waitUntil: "domcontentloaded" });
      const heading = page.locator(".gallery-product-heading");
      await expect(heading, url).toBeVisible();
      const svg = page.locator('.main-photo svg[viewBox="0 0 716 716"]');
      if (!measured && !(await svg.count())) continue;
      const hits = await svg.evaluate(async (overlay) => {
        await document.fonts.ready;
        const head = document.querySelector(".gallery-product-heading")!;
        const boxes = [...head.querySelectorAll("[role=heading], p")].map((e) =>
          e.getBoundingClientRect(),
        );
        return [...overlay.children].flatMap((g) => {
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
      if (hits.length) collisions.push(`${url}: ${hits.join(", ")}`);
    }
    expect(collisions).toEqual([]);
  });
