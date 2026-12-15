import { expect, test } from "@playwright/test";
import products from "../../src/data/mock/products.json";

test.skip(
  ({ isMobile }) => !isMobile,
  "Кнопки поверх фото — только на телефоне",
);

const variants = products.flatMap((product) =>
  product.variants.map((variant) => ({
    url: `/product/${product.slug}?v=${encodeURIComponent(variant.id)}`,
    id: variant.id,
    measured: Object.values(variant.measurements).some((value) =>
      /\d/.test(value),
    ),
  })),
);

for (const [width, height] of [
  [360, 740],
  [390, 844],
  [430, 932],
] as const)
  test(`размеры на фото не уходят под кнопки «Поделиться» и «Закрыть», ${width}×${height}`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    const collisions: string[] = [];
    for (const { url, measured, id } of variants) {
      await page.goto(url, { waitUntil: "domcontentloaded" });
      const photo = page.locator(".main-photo [data-product-photo]");
      await expect(photo, url).toHaveAttribute("data-product-photo", id);
      const controls = page.locator(".main-photo .photo-tools button:visible");
      await expect(controls, url).toHaveCount(2);
      const svg = photo.locator('svg[viewBox="0 0 716 716"]');
      if (!measured && !(await svg.count())) continue;
      const hits = await svg.evaluate(async (overlay) => {
        await document.fonts.ready;
        const head = overlay.closest(".main-photo")!;
        const boxes = [...head.querySelectorAll(".photo-tools button")].map(
          (e) => e.getBoundingClientRect(),
        );
        const rect = head.getBoundingClientRect();
        if (
          boxes.some(
            (b) =>
              b.left < rect.left + rect.width * 0.5 ||
              b.right > rect.right ||
              b.top < rect.top ||
              b.bottom > rect.top + rect.height * 0.25,
          )
        )
          return ["кнопка за пределами правого верхнего угла"];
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
