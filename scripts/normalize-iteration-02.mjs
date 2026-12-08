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
  if (process.argv[3] === "calculator" && !name.includes("-")) continue;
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
  const reference = path.join(
    images,
    "calculator",
    name.endsWith("-with") ? "with-flap.webp" : "without-flap.webp",
  );
  const {
    data: alpha,
    info: { width, height },
  } = await sharp(reference)
    .ensureAlpha()
    .extractChannel("alpha")
    .raw()
    .toBuffer({ resolveWithObject: true });
  // Align the replacement texture to the original opaque silhouette. Reuse its
  // antialiased boundary so all six renderings retain exactly the same seams.
  let left = width,
    right = 0,
    top = height,
    bottom = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alpha[y * width + x] < 128) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  const background = name.startsWith("white") ? "#ecebea" : "#b2b4b6";
  const aligned = await sharp(subject)
    .resize(right - left + 1, bottom - top + 1, { fit: "fill" })
    .flatten({ background })
    .png()
    .toBuffer();
  const surface = await sharp({
    create: { width, height, channels: 3, background },
  })
    .composite([{ input: aligned, top, left }])
    .removeAlpha()
    .png()
    .toBuffer();
  await sharp(surface)
    .removeAlpha()
    .joinChannel(alpha, { raw: { width, height, channels: 1 } })
    .webp({ quality: 90, alphaQuality: 100, exact: true })
    .toFile(path.join(images, "calculator", name + ".webp"));
}
