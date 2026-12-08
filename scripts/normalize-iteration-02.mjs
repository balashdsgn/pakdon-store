import sharp from "sharp";
import { readFile } from "node:fs/promises";
import path from "node:path";

// Input stems match the six generated PNGs. Keep each mailer's body and seam
// aligned to the transparent reference while changing only the material.
const source = process.argv[2];
if (!source) throw new Error("Укажите каталог исходных PNG");
const images = "public/images";
for (const name of [
  "wholesale",
  "factory",
  "white-with",
  "white-without",
  "silver-with",
  "silver-without",
]) {
  const input = await readFile(path.join(source, name + ".png"));
  const subject = await sharp(input)
    .trim({ background: "#00000000", threshold: 16 })
    .png()
    .toBuffer();
  if (name === "wholesale" || name === "factory") {
    await sharp(subject)
      .resize({
        width: 840,
        height: 720,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 86 })
      .toFile(path.join(images, "editorial", name + "-02.webp"));
    continue;
  }
  const flap = name.endsWith("-with");
  const width = 728,
    height = 936,
    top = flap ? 0 : 184;
  const aligned = await sharp(subject)
    .resize(width, height - top, { fit: "fill" })
    .png()
    .toBuffer();
  await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: aligned, top, left: 0 }])
    .webp({ quality: 90 })
    .toFile(path.join(images, "calculator", name + ".webp"));
}
