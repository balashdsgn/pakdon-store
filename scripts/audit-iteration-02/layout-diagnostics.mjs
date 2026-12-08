import { join } from "node:path";
import {
  chromium,
  base,
  out,
  phase,
  saveJson,
} from "../audit-iteration-01/runtime.mjs";
import { installObserver, summarize } from "./observe.mjs";
const browser = await chromium.launch();
const data = [];
try {
  for (const [key, width] of [
    ["search", 1440],
    ["article", 390],
    ["article", 1440],
  ]) {
    const c = await browser.newContext({
      viewport: { width, height: width === 390 ? 844 : 900 },
      isMobile: width === 390,
      hasTouch: width === 390,
      deviceScaleFactor: 1,
    });
    try {
      const chunks = [];
      await c.exposeBinding("__auditReceive", (_, x) => chunks.push(x));
      await c.addInitScript(installObserver);
      const p = await c.newPage();
      await p.goto(base + (key === "article" ? "/articles" : "/"), {
        waitUntil: "domcontentloaded",
      });
      await p.locator("html[data-shop-ready=true] main").waitFor();
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(500);
      if (key === "search") {
        const input = p
          .locator('.site-head input[aria-label="Поиск по магазину"]')
          .first();
        await input.click();
        await p.waitForTimeout(350);
        await p.evaluate(() => window.__auditMotion.start());
        await input.pressSequentially("пакет", { delay: 95 });
        await p.getByRole("option").first().waitFor();
      } else {
        const open = p
          .getByRole("button", {
            name: /Фильтр по категории товара|Фильтр.*категор/,
          })
          .first();
        await open.click();
        const item = p
          .getByRole("dialog")
          .getByRole("button", { name: /Пакеты ВПП/ })
          .first();
        await item.waitFor();
        await p.waitForTimeout(450);
        await p.evaluate(() => window.__auditMotion.start());
        await item.click();
      }
      await p.waitForTimeout(1300);
      await p.evaluate(() => window.__auditMotion.stop());
      await p.waitForTimeout(90);
      const m = summarize(chunks);
      data.push({
        key,
        width,
        method:
          "Один пользовательский ввод, без съёмки скриншотов и прокрутки аудитом в интервале наблюдения",
        ...m,
      });
      console.log(
        key,
        width,
        m.raw,
        m.cls,
        m.shifts.map((s) => [s.value, s.recent, s.sources[0]?.node]),
      );
    } finally {
      await c.close();
    }
  }
} finally {
  await browser.close();
}
await saveJson(join(out, phase, "layout-diagnostics.json"), { base, data });
