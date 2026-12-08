import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const [stage, route] = process.argv.slice(2);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  await page.goto((process.env.TEST_URL ?? "http://127.0.0.1:4368") + route, {
    waitUntil: "networkidle",
  });
  await page.evaluate(() => document.fonts.ready);
  await mkdir("docs/screenshots/stages", { recursive: true });
  await page.screenshot({ path: "docs/screenshots/stages/" + stage + ".png" });
} finally {
  await browser.close();
}
