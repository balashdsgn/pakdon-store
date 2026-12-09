import { expect, it } from "vitest";
import sharp from "sharp";
import path from "node:path";
import { stat } from "node:fs/promises";
import categories from "../../src/data/mock/categories.json";

it("оставляет место для текста на прозрачных обложках каталога и опта", async () => {
  const covers = [
    ...categories.map((category) => category.hero.image),
    "/images/category-covers/wholesale.webp",
  ];
  for (const asset of covers) {
    const file = path.join(process.cwd(), "public", asset);
    expect((await stat(file)).size, asset).toBeLessThanOrEqual(120_000);
    const image = sharp(file);
    const metadata = await image.metadata();
    expect([metadata.width, metadata.height, metadata.hasAlpha], asset).toEqual([
      1536, 1536, true,
    ]);
    const alpha = await image.extractChannel("alpha").raw().toBuffer();
    let occupied = 0;
    for (let y = 0; y < 1536; y++) {
      const row = alpha.subarray(y * 1536, (y + 1) * 1536);
      if (row.subarray(0, y < 384 ? 1536 : 845).some((a) => a > 0)) {
        throw new Error(asset + ": изображение попало в текстовую зону");
      }
      if (row.some((a) => a > 200)) occupied++;
    }
    expect(occupied, asset).toBeGreaterThan(200);
  }
});
