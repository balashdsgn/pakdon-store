import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { makeFixture, seed } from "./qa-fixture.mjs";
const base = process.env.TEST_URL ?? "http://127.0.0.1:4369",
  dir = "docs/quality";
await mkdir(dir, { recursive: true });
const reference = JSON.parse(
    await readFile("scripts/figma-reference.json", "utf8"),
  ),
  fixture = await makeFixture();
const browser = await chromium.launch(),
  checks = [];
try {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 390 ? 844 : 900 },
      reducedMotion: "reduce",
    });
    try {
      const page = await context.newPage();
      await page.goto(base + "/robots.txt");
      await seed(page, fixture);
      for (const route of [
        ...new Set(
          reference.anchors.filter((a) => a.width === width).map((a) => a.path),
        ),
      ]) {
        await page.goto(base + route, { waitUntil: "networkidle" });
        await page.locator("html[data-shop-ready] main").waitFor();
        await page.evaluate(() => document.fonts.ready);
        for (const a of reference.anchors.filter(
          (a) => a.width === width && a.path === route,
        )) {
          const r = await page.locator(a.selector).first().boundingBox();
          if (!r) throw Error(a.selector);
          const actual = { x: r.x, y: r.y, w: r.width, h: r.height };
          const delta = Object.fromEntries(
            [...a.axes].map((k) => [
              k,
              Number((actual[k] - a.expected[k]).toFixed(2)),
            ]),
          );
          checks.push({
            ...a,
            actual,
            delta,
            within2: Object.values(delta).every((n) => Math.abs(n) <= 2),
          });
        }
      }
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
await writeFile(dir + "/geometry.json", JSON.stringify(checks, null, 2));
console.log(
  checks.filter((c) => c.within2).length +
    "/" +
    checks.length +
    " anchors within 2 px",
);
for (const c of checks.filter((c) => !c.within2))
  console.log(c.width, c.selector, JSON.stringify(c.delta));
if (process.argv.includes("--geometry-only")) process.exit(0);
const manifest = JSON.parse(
  await readFile("docs/screenshots/manifest.json", "utf8"),
);
const images = [];
for (const frame of reference.frames) {
  const record = manifest.find((s) => s.id === frame.shot && s.w === frame.w);
  if (!record) throw Error("Missing capture " + frame.shot + " " + frame.w);
  const expected = "../figma-screens/" + frame.id.replace(":", "-") + ".png",
    actual = "../screenshots/" + record.file;
  const f = sharp("docs/quality/" + expected),
    s = sharp("docs/quality/" + actual),
    fm = await f.metadata(),
    sm = await s.metadata();
  const height = Math.min(frame.w === 390 ? 844 : 900, fm.height, sm.height),
    size = { left: 0, top: 0, width: frame.w, height };
  const [a, b] = await Promise.all([
    f.extract(size).removeAlpha().raw().toBuffer(),
    s.extract(size).removeAlpha().raw().toBuffer(),
  ]);
  let changed = 0;
  for (let i = 0; i < a.length; i += 3)
    if (
      Math.max(
        Math.abs(a[i] - b[i]),
        Math.abs(a[i + 1] - b[i + 1]),
        Math.abs(a[i + 2] - b[i + 2]),
      ) > 24
    )
      changed++;
  images.push({
    ...frame,
    expected,
    actual,
    comparedHeight: height,
    changedPercent: +((100 * changed) / (height * frame.w)).toFixed(2),
  });
}
await writeFile(dir + "/comparison.json", JSON.stringify(images, null, 2));
await writeFile(
  dir + "/figma.html",
  '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Сверка с Figma</title><style>body{font:16px system-ui;color:#23376c;max-width:1450px;margin:2rem auto;padding:0 1rem}details{margin:.8rem 0}summary{cursor:pointer;padding:.6rem;background:#ecf0f2;border-radius:8px}section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}img{width:100%;height:auto}figure{margin:.5rem 0}p{max-width:60rem}small{color:#53627d}</style><h1>Сверка магазина с Figma</h1><p>Слева исходный фрейм, справа снимок приложения. Процент показывает долю пикселей с разницей более 24 уровней хотя бы в одном канале RGB в первой видимой области. На результат влияют содержимое заказа, варианты товаров и состояние прокрутки.</p>' +
    images
      .map(
        (f) =>
          "<details><summary>" +
          f.name +
          " · " +
          f.w +
          " px · " +
          f.id +
          " <small>(" +
          f.changedPercent +
          '%)</small></summary><section><figure><figcaption>Figma</figcaption><a href="' +
          f.expected +
          '"><img loading="lazy" src="' +
          f.expected +
          '" alt="Макет"></a></figure><figure><figcaption>Демоверсия</figcaption><a href="' +
          f.actual +
          '"><img loading="lazy" src="' +
          f.actual +
          '" alt="Снимок магазина"></a></figure></section></details>',
      )
      .join("") +
    "</html>",
);
