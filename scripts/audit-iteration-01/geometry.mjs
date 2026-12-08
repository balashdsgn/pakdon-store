import { join } from "node:path";
import { inspect } from "./metrics.mjs";
import {
  chromium,
  out,
  phase,
  prepare,
  profile,
  readJson,
  saveJson,
} from "./runtime.mjs";
const dims = [
  [320, 740],
  [360, 780],
  [375, 812],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1199, 900],
  [1200, 900],
  [1280, 800],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
  [3440, 1440],
  [3840, 2160],
];
const categories = await readJson("src/data/mock/categories.json");
const paths = [
  "/",
  "/catalog",
  ...categories.map((c) => "/catalog/" + c.slug),
  "/product/paket-vpp",
  "/cart",
  "/calculator",
  "/wholesale",
  "/articles",
];
const result = [];
const todo = [...dims];
const browser = await chromium.launch();
try {
  await Promise.all(
    Array.from({ length: Number(process.env.AUDIT_JOBS ?? 2) }, async () => {
      for (let d; (d = todo.shift());) {
        const [width, height] = d,
          ctx = await browser.newContext(profile(width, height));
        try {
          const page = await ctx.newPage();
          page.setDefaultTimeout(7500);
          for (const path of paths) {
            try {
              await prepare(page, path, path === "/cart");
              const m = await page.evaluate(inspect);
              result.push({ width, path, ...m });
            } catch (e) {
              result.push({
                width,
                path,
                error: String(e).split("\n").slice(0, 3).join(" "),
              });
            }
          }
        } finally {
          await ctx.close();
        }
        console.log(width + " px");
      }
    }),
  );
} finally {
  await browser.close();
}
result.sort((a, b) => a.width - b.width || a.path.localeCompare(b.path));
await saveJson(join(out, phase, "geometry.json"), result);
const failures = result.filter(
  (r) =>
    r.error || r.overflow || r.bannerOverlap?.length || r.clippedTitles?.length,
);
console.log(
  result.length + " измерений, " + failures.length + " с замечаниями",
);
if (failures.length) process.exitCode = 1;
