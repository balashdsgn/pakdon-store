import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { makeFixture, seed } from "./qa-fixture.mjs";
const base = process.env.TEST_URL ?? "http://127.0.0.1:4369",
  line = await makeFixture();
const browser = await chromium.launch(),
  measurements = [],
  layout = [];
const routes = [
  "/",
  "/catalog/paket-vpp",
  "/product/paket-vpp",
  "/cart",
  "/articles",
  "/calculator",
  "/wholesale",
];
try {
  for (const width of [320, 375, 390, 768, 1024, 1200, 1440, 1920]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: width < 768,
      reducedMotion: "reduce",
    });
    try {
      const page = await context.newPage();
      await page.goto(base + "/robots.txt");
      await seed(page, line);
      for (const route of routes) {
        await page.goto(base + route, { waitUntil: "networkidle" });
        if (route === "/cart") await page.locator(".ck-line").first().waitFor();
        await page.evaluate(() => document.fonts.ready);
        layout.push(
          await page.evaluate(
            ({ route, width }) => ({
              route,
              width,
              documentWidth: document.documentElement.scrollWidth,
              clientWidth: document.documentElement.clientWidth,
              rootFont: getComputedStyle(document.documentElement).fontSize,
            }),
            { route, width },
          ),
        );
        if ((width === 375 || width === 1440) && routes.indexOf(route) < 4) {
          const bytes = await page.evaluate(() => {
            const entries = performance
              .getEntriesByType("resource")
              .filter((e) => e.name.includes("/_next/static/"));
            return Object.fromEntries(
              ["js", "css"].map((ext) => [
                ext,
                entries
                  .filter((e) => new URL(e.name).pathname.endsWith("." + ext))
                  .reduce((n, e) => n + e.encodedBodySize, 0),
              ]),
            );
          });
          await page.evaluate(() => {
            window.padEventSamples = [];
            const observer = new PerformanceObserver((list) => {
              for (const e of list.getEntries())
                if (e.interactionId) window.padEventSamples.push(e.duration);
            });
            observer.observe({
              type: "event",
              buffered: true,
              durationThreshold: 16,
            });
          });
          if (route === "/") {
            await page.getByRole("button", { name: "Открыть чат" }).click();
            await page.keyboard.press("Escape");
          }
          if (route === "/catalog/paket-vpp") {
            await page
              .getByRole("button", { name: "Белый крафт", exact: true })
              .click();
            await page.locator(".product-card").first().waitFor();
          }
          if (route === "/product/paket-vpp") {
            await page
              .getByRole("button", { name: "Открыть фотографии товара" })
              .click();
            await page.keyboard.press("Escape");
          }
          if (route === "/cart")
            await page
              .getByRole("button", { name: /Увеличить количество/ })
              .first()
              .click();
          await page.waitForTimeout(300);
          const events = await page.evaluate(() => window.padEventSamples);
          measurements.push({
            route,
            width,
            bytes,
            eventSamples: events,
            maxEventMs: events.length ? Math.max(...events) : null,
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
await mkdir("docs/quality", { recursive: true });
await writeFile(
  "docs/quality/browser.json",
  JSON.stringify({ layout, measurements }, null, 2),
);
const overflow = layout.filter(
  (l) => l.documentWidth > l.width + 1 || l.clientWidth > l.width + 1,
);
console.log(
  layout.length + " проверок ширины, переполнений " + overflow.length,
);
if (overflow.length) {
  console.log(overflow);
  process.exitCode = 1;
}
