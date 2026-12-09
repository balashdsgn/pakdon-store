import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const publicRoot = path.resolve("public");
const directories = [
  "pakdon",
  "catalog",
  "categories",
  "category-covers",
  "storefront-tiles",
  "banners",
  "editorial",
  "calculator",
];
const manifest = {};
async function generate(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries.sort((a, b) =>
    a.name.localeCompare(b.name, "en"),
  )) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await generate(file);
    } else if (/\.(avif|jpe?g|png|webp)$/i.test(entry.name)) {
      const thumb = sharp(file).resize({
        width: 16,
        height: 16,
        fit: "inside",
        withoutEnlargement: true,
      });
      let buffer = await thumb
        .clone()
        .webp({ quality: 48, alphaQuality: 45 })
        .toBuffer();
      if (buffer.length > 300)
        buffer = await thumb.webp({ quality: 22, alphaQuality: 25 }).toBuffer();
      const url =
        "/" + path.relative(publicRoot, file).split(path.sep).join("/");
      manifest[url] = "data:image/webp;base64," + buffer.toString("base64");
    }
  }
}
for (const name of directories)
  await generate(path.join(publicRoot, "images", name));
const output = "src/data/generated/placeholders.json";
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(manifest, null, 2) + "\n");
const measured = Object.entries(manifest).filter(([src]) =>
  /^\/images\/(catalog|pakdon)\//.test(src),
);
const rules = measured.map(
  ([src, preview]) =>
    `[data-measured-frame=${JSON.stringify(src)}] { --frame-preview: url("${preview}"); }`,
);
await writeFile(
  "src/data/generated/measured-previews.css",
  rules.join("\n") + "\n",
);
console.log(`Generated ${Object.keys(manifest).length} image previews.`);
