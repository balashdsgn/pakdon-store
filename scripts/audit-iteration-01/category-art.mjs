import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  chromium,
  out,
  prepare,
  profile,
  readJson,
  saveJson,
  sharp,
} from "./runtime.mjs";

const source = await readJson(
  new URL("./category-art-source.json", import.meta.url),
);
const alpha = await sharp(source.projectExport)
  .extractChannel(3)
  .raw()
  .toBuffer();
if (createHash("sha256").update(alpha).digest("hex") !== source.alphaSha256)
  throw Error("Альфа-канал исходной иллюстрации отличается от Figma");
const sizes = [
  [390, 844],
  [1440, 900],
];
function position(layer, image, opaque, fit) {
  const sx = layer.w / image.w,
    sy = layer.h / image.h;
  const scale = fit === "contain" ? Math.min(sx, sy) : Math.max(sx, sy);
  return {
    x: layer.x + (layer.w - image.w * scale) / 2 + opaque.x * scale,
    y: layer.y + (layer.h - image.h * scale) / 2 + opaque.y * scale,
    w: opaque.w * scale,
    h: opaque.h * scale,
  };
}
const relative = (rect, hero) => ({
  ...rect,
  x: rect.x - hero.x,
  y: rect.y - hero.y,
});
const delta = (a, b) =>
  Object.fromEntries(
    ["x", "y", "w", "h"].map((k) => [k, Math.round((a[k] - b[k]) * 100) / 100]),
  );
const audit = [];
const browser = await chromium.launch();
try {
  for (const [width, height] of sizes) {
    const design = source.frames.find((f) => f.width === width);
    const ctx = await browser.newContext(profile(width, height));
    try {
      const page = await ctx.newPage();
      await prepare(page, "/catalog/paket-vpp");
      const asset = await page
        .locator(".category-hero img")
        .evaluate(async (img) => {
          await img.decode();
          const box = (el) => {
            const r = el.getBoundingClientRect();
            return {
              x: r.x + scrollX,
              y: r.y + scrollY,
              w: r.width,
              h: r.height,
            };
          };
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const c = canvas.getContext("2d");
          c.drawImage(img, 0, 0);
          const pixels = c.getImageData(0, 0, canvas.width, canvas.height).data;
          let minX = canvas.width,
            minY = canvas.height,
            maxX = -1,
            maxY = -1;
          for (let y = 0; y < canvas.height; y++)
            for (let x = 0; x < canvas.width; x++) {
              if (!pixels[(y * canvas.width + x) * 4 + 3]) continue;
              minX = Math.min(minX, x);
              maxX = Math.max(maxX, x);
              minY = Math.min(minY, y);
              maxY = Math.max(maxY, y);
            }
          return {
            image: { w: canvas.width, h: canvas.height },
            opaque: {
              x: minX,
              y: minY,
              w: maxX - minX + 1,
              h: maxY - minY + 1,
            },
            layer: box(img),
            hero: box(img.closest(".category-hero")),
            fit: getComputedStyle(img).objectFit,
            objectPosition: getComputedStyle(img).objectPosition,
            bitmap:
              new URL(img.currentSrc).pathname + new URL(img.currentSrc).search,
          };
        });
      if (
        asset.fit !== "contain" ||
        asset.objectPosition !== "50% 50%" ||
        asset.opaque.w < 1
      )
        throw Error("Проверьте новое правило размещения изображения");
      const expected = position(
        design.frameLayer,
        source.dimensions,
        source.nontransparent,
        "cover",
      );
      const actual = position(
        asset.layer,
        asset.image,
        asset.opaque,
        asset.fit,
      );
      const designInBanner = relative(expected, design.frameHero),
        buildInBanner = relative(actual, asset.hero);
      const key = design.frame.replace(":", "-");
      const screenshot = await page
        .locator(".category-hero")
        .screenshot({ animations: "disabled" });
      const ref = await sharp(join("docs/figma-screens", key + ".png"))
        .extract({
          left: design.frameHero.x,
          top: design.frameHero.y,
          width: design.frameHero.w,
          height: design.frameHero.h,
        })
        .png()
        .toBuffer();
      const live = await sharp(screenshot).metadata();
      const file = "figma/" + key + "-category-illustration.webp";
      await sharp({
        create: {
          width: design.frameHero.w + live.width,
          height: Math.max(design.frameHero.h, live.height),
          channels: 3,
          background: "#ffffff",
        },
      })
        .composite([
          { input: ref, left: 0, top: 0 },
          { input: screenshot, left: design.frameHero.w, top: 0 },
        ])
        .webp({ quality: 95 })
        .toFile(join(out, "after", file));
      audit.push({
        width,
        frame: design.frame,
        file,
        expected,
        actual,
        deltaOnPage: delta(actual, expected),
        designInBanner,
        buildInBanner,
        deltaInBanner: delta(buildInBanner, designInBanner),
        asset,
      });
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
await saveJson(join(out, "after/category-illustration.json"), {
  source,
  views: audit,
});
const fmt = (n) => n.toFixed(2).replace(".", ",");
const geom = (v) => [v.x, v.y, v.w, v.h].map(fmt).join(" / ");
const lines = [
  "# Иллюстрация на обложке «Пакеты ВПП»",
  "",
  "Оба макета Figma используют одно растровое изображение 1074 × 540 px. Альфа-канал проектного экспорта совпал с исходником из Figma побайтно. Границы рисунка определены по крайним пикселям с альфа-каналом больше нуля. Вместе со сглаженной кромкой рисунок занимает 486 × 318 px с координат (576, 39).",
  "",
  "Браузер декодировал фактически загруженное изображение. В таблице приведены его положение относительно обложки и размеры в CSS-пикселях. В каждой паре слева макет Figma, справа снимок магазина. Положительные значения смещения означают сдвиг вправо и вниз.",
  "",
  "| Ширина окна | Макет, x / y / ширина / высота | Сборка, x / y / ширина / высота | Смещение x / y | Разница ширины / высоты |",
  "|---:|---|---|---|---|",
];
for (const v of audit)
  lines.push(
    "| [" +
      v.width +
      " px](" +
      v.file +
      ") | " +
      geom(v.designInBanner) +
      " | " +
      geom(v.buildInBanner) +
      " | " +
      fmt(v.deltaInBanner.x) +
      " / " +
      fmt(v.deltaInBanner.y) +
      " | " +
      fmt(v.deltaInBanner.w) +
      " / " +
      fmt(v.deltaInBanner.h) +
      " |",
  );
lines.push(
  "",
  "[Положение на странице, размер декодированного растра и данные слоёв Figma](category-illustration.json).",
  "",
);
await writeFile(join(out, "after/category-illustration.md"), lines.join("\n"));
console.log(audit.map((v) => [v.width, v.deltaInBanner, v.deltaOnPage]));
