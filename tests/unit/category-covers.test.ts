import { expect, it } from "vitest";
import sharp from "sharp";
import path from "node:path";
import categories from "../../src/data/mock/categories.json";

it("декодирует прозрачную обложку всех 12 категорий, включая будущие", async () => {
  expect(categories).toHaveLength(12);
  await Promise.all(
    categories.map(async (category) => {
      const file = path.join(process.cwd(), "public", category.hero.image);
      const { info, data } = await sharp(file)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      expect([info.width, info.height], category.slug).toEqual([768, 768]);
      expect(data[3], category.slug).toBe(0);
      expect(
        data.some((alpha, index) => index % 4 === 3 && alpha > 200),
        category.slug,
      ).toBe(true);
    }),
  );
});
