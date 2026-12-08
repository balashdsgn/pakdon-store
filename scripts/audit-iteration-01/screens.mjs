import { inspect } from "./metrics.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  chromium,
  out,
  phase,
  prepare,
  profile,
  readyImages,
  routes,
  saveJson,
  sharp,
  technicalRoutes,
} from "./runtime.mjs";

const sizes =
  phase === "before"
    ? [
        [390, 844],
        [1024, 768],
        [1440, 900],
      ]
    : [
        [320, 740],
        [375, 812],
        [390, 844],
        [430, 932],
        [768, 1024],
        [1024, 768],
        [1200, 900],
        [1280, 800],
        [1366, 768],
        [1440, 900],
        [1920, 1080],
        [2560, 1440],
        [3440, 1440],
        [3840, 2160],
      ];
const selected = process.env.AUDIT_WIDTHS?.split(",").map(Number);
const technical = process.env.AUDIT_EXTRA === "states";
const target = join(
  out,
  phase === "before" ? "before" : "responsive",
  ...(technical ? ["states"] : []),
);
const checklist = technical ? technicalRoutes : await routes();
const screens = [],
  errors = [];
const todo = sizes.filter(([w]) => !selected || selected.includes(w));
async function worker(browser) {
  for (let size; (size = todo.shift());) {
    const [w, h] = size;
    const ctx = await browser.newContext(profile(w, h));
    try {
      const page = await ctx.newPage();
      page.setDefaultTimeout(7500);
      const pageErrors = [];
      page.on("pageerror", (error) => pageErrors.push(String(error)));
      const folder = join(target, String(w));
      await mkdir(folder, { recursive: true });
      for (const [id, path, cart] of checklist) {
        pageErrors.length = 0;
        try {
          await prepare(page, path, cart);
          if (technical && id !== "state-error")
            await page
              .locator('main [role="status"][aria-busy="true"]')
              .first()
              .waitFor();
          else
            await page
              .locator("main h1")
              .first()
              .waitFor({ state: "attached" });
          await readyImages(page);
          const diagnostics = await page.evaluate(inspect);
          const capture = await page.screenshot({
            fullPage: true,
            animations: "disabled",
            timeout: 45000,
          });
          const large = diagnostics.document.some((n) => n > 16383);
          const file = w + "/" + id + (large ? ".png" : ".webp");
          if (large) await writeFile(join(target, file), capture);
          else
            await sharp(capture)
              .webp({ quality: 79, effort: 2 })
              .toFile(join(target, file));
          const row = {
            id,
            path: id === "order-success" ? "/order/success/[id]" : path,
            w,
            h,
            file,
            diagnostics,
            errors: [...pageErrors],
          };
          screens.push(row);
          if (
            diagnostics.overflow ||
            (!technical && diagnostics.h1 !== 1) ||
            diagnostics.missing.length ||
            row.errors.length
          )
            errors.push(row);
        } catch (error) {
          errors.push({
            id,
            path,
            w,
            h,
            error: String(error).split("\n").slice(0, 4).join(" "),
          });
        }
      }
      console.log(
        w +
          " px: " +
          screens.filter((row) => row.w === w).length +
          "/" +
          checklist.length,
      );
    } finally {
      await ctx.close();
    }
  }
}
const browser = await chromium.launch();
try {
  await Promise.all(
    Array.from({ length: Number(process.env.AUDIT_JOBS ?? 2) }, () =>
      worker(browser),
    ),
  );
} finally {
  await browser.close();
}
screens.sort((a, b) => a.id.localeCompare(b.id) || a.w - b.w);
const suffix = selected ? "-" + selected.join("-") : "";
await saveJson(join(target, "manifest" + suffix + ".json"), screens);
await saveJson(join(target, "checks" + suffix + ".json"), errors);
console.log(
  screens.length + " полноразмерных скриншотов, ошибок " + errors.length,
);
if (errors.length) {
  console.log(errors.map((e) => [e.id, e.w, e.error ?? e.errors]));
  process.exitCode = 1;
}
