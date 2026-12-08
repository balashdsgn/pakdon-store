import AxeBuilder from "@axe-core/playwright";
import { join } from "node:path";
import {
  chromium,
  base,
  out,
  phase,
  fixture,
  seed,
  saveJson,
} from "../audit-iteration-01/runtime.mjs";
const browser = await chromium.launch();
const reports = [];
try {
  for (const width of [390, 1440]) {
    const mobile = width === 390;
    const context = await browser.newContext({
      viewport: { width, height: mobile ? 844 : 900 },
      isMobile: mobile,
      hasTouch: mobile,
      locale: "ru-RU",
    });
    try {
      const page = await context.newPage();
      await page.goto(base + "/robots.txt");
      await seed(page, fixture);
      for (const path of [
        "/",
        "/catalog/paket-vpp",
        "/product/paket-vpp",
        "/cart",
        "/calculator",
        "/wholesale",
        "/articles",
        "/about",
      ]) {
        const response = await page.goto(base + path, {
          waitUntil: "domcontentloaded",
        });
        if (response?.status() !== 200)
          throw Error(path + " " + response?.status());
        await page.locator("html[data-shop-ready=true] main").waitFor();
        if (path === "/cart") await page.locator(".ck-line").first().waitFor();
        await page.evaluate(() => document.fonts.ready);
        const result = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        reports.push({
          path,
          width,
          time: result.timestamp,
          engine: result.testEngine,
          passes: result.passes.length,
          violations: result.violations.map((v) => ({
            rule: v.id,
            impact: v.impact,
            count: v.nodes.length,
            selectors: v.nodes.map((n) => n.target),
          })),
          incomplete: result.incomplete.map((v) => ({
            rule: v.id,
            count: v.nodes.length,
          })),
        });
      }
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
await saveJson(join(out, phase, "accessibility.json"), {
  base,
  method:
    "Открытая страница после гидрации; три позиции в корзине, эмуляция Chromium.",
  reports,
});
