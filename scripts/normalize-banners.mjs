import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";
// The source exports stay intact so subsequent runs always start with the original alpha channel.
const directory = path.resolve("public/images/banners");
await mkdir(path.join(directory, "normalized"), { recursive: true });
for (const id of ["finance", "discount", "delivery"]) {
  const source = path.join(directory, id + ".webp");
  const cut = await sharp(source)
    .trim({ background: "#00000000", threshold: 8 })
    .png()
    .toBuffer();
  const subject = await sharp(cut)
    .resize({ width: 684, height: 532, fit: "inside" })
    .png()
    .toBuffer();
  await sharp({
    create: {
      width: 720,
      height: 560,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: subject, gravity: "centre" }])
    .webp({ quality: 90 })
    .toFile(path.join(directory, "normalized", id + ".webp"));
}
