import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium, devices, webkit } from "@playwright/test";

const base = new URL(process.env.TEST_URL);
const output = process.env.SHOT_DIR;
if (!output) throw new Error("Set SHOT_DIR to the evidence directory.");
const result = [];
const selector = ".main-photo [data-measured-frame]";

for (const [engine, type, device] of [
  ["Chromium", chromium, "Pixel 5"],
  ["WebKit", webkit, "iPhone 13"],
]) {
  const browser = await type.launch();
  try {
    for (const mode of ["cold", "reduced", "noJS"]) {
      const scripts = Promise.withResolvers();
      const photos = Promise.withResolvers();
      const ctx = await browser.newContext({
        ...devices[device],
        javaScriptEnabled: mode !== "noJS",
        reducedMotion: mode === "reduced" ? "reduce" : "no-preference",
      });
      try {
        const page = await ctx.newPage();
        if (mode !== "noJS") {
          await page.route("**/_next/static/chunks/*.js*", async (route) => {
            await scripts.promise;
            await route.continue().catch(() => undefined);
          });
          await page.route(
            (url) =>
              url.searchParams.get("url")?.startsWith("/images/catalog/") ??
              false,
            async (route) => {
              await photos.promise;
              await route.continue().catch(() => undefined);
            },
          );
        }
        await page.goto(new URL("/product/paket-vpp", base).href, {
          waitUntil: mode === "noJS" ? "load" : "commit",
        });
        const frame = page.locator(selector).first();
        const read = () =>
          frame.evaluate((el) => {
            const img = el.querySelector("img"),
              svg = el.querySelector("svg"),
              preview = getComputedStyle(el, "::before");
            return {
              complete: img.complete && img.naturalWidth > 0,
              image: Number(getComputedStyle(img).opacity),
              lines: Number(getComputedStyle(svg).opacity),
              preview: preview.display === "none" ? 0 : Number(preview.opacity),
              hasPreview: preview.backgroundImage.includes("data:image/webp"),
              animation: getComputedStyle(img).animationName,
              hydrated: document.documentElement.dataset.shopReady === "true",
              w:
                img.currentSrc && new URL(img.currentSrc).searchParams.get("w"),
            };
          });
        await frame.evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
        if (mode === "noJS") {
          const visible = await read();
          assert.ok(
            visible.complete && visible.image === 1 && visible.lines === 1,
          );
          result.push({ engine, mode, visible });
          continue;
        }
        await page.waitForFunction(
          (selector) =>
            getComputedStyle(
              document.querySelector(selector),
              "::before",
            ).backgroundImage.includes("data:image/webp"),
          selector,
        );
        const waiting = await read();
        assert.ok(
          !waiting.complete &&
            waiting.image === 0 &&
            waiting.lines === 0 &&
            waiting.preview === 1 &&
            waiting.hasPreview,
        );
        const trace = await frame.evaluateHandle((el) => {
          const img = el.querySelector("img"),
            svg = el.querySelector("svg"),
            frames = [];
          let id = 0;
          function sample() {
            frames.push([
              Math.round(performance.now()),
              Number(getComputedStyle(img).opacity),
              Number(getComputedStyle(svg).opacity),
            ]);
            id = requestAnimationFrame(sample);
          }
          sample();
          return {
            finish() {
              cancelAnimationFrame(id);
              return frames;
            },
          };
        });
        photos.resolve();
        // Keep all external JavaScript blocked while the image itself finishes.
        await page.waitForFunction(
          (selector) => {
            const frame = document.querySelector(selector),
              img = frame.querySelector("img");
            return (
              img.complete &&
              img.naturalWidth &&
              Number(getComputedStyle(img).opacity) === 1 &&
              Number(getComputedStyle(frame.querySelector("svg")).opacity) === 1
            );
          },
          selector,
          { timeout: 10000 },
        );
        const painted = await read();
        const frames = await trace.evaluate((trace) => trace.finish());
        assert.ok(!painted.hydrated && painted.complete);
        assert.ok(
          frames.every(([, image, lines]) => Math.abs(image - lines) <= 0.02),
        );
        if (mode === "reduced") assert.equal(painted.animation, "none");
        result.push({ engine, mode, waiting, painted, frames });
      } finally {
        photos.resolve();
        scripts.resolve();
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
}
await mkdir(output, { recursive: true });
await writeFile(
  path.join(output, "photo-reveal.json"),
  JSON.stringify(result, null, 2) + "\n",
);
console.log(
  `Verified ${result.length} photo rendering modes in Chromium and WebKit.`,
);
