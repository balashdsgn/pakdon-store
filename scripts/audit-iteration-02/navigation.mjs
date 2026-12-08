import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, base, out, phase } from "../audit-iteration-01/runtime.mjs";

const directory = join(out, phase, "navigation");
await mkdir(directory, { recursive: true });
const inputs = [
  ["header", ".site-head"],
  ["telephone", ".site-head .phone-trigger"],
  ["profile", ".site-head .mobile-icon.account"],
  ["burger", ".site-head .burger-button"],
  ["search", ".site-head .searchbox"],
  ["account", ".site-head .head-account"],
  ["cart", ".site-head .head-cart"],
  ["sidebar", ".side .nav-card"],
  ["sidebar-phones", ".side .nav-phones"],
];
async function geometry(page, pairs) {
  const values = {};
  for (const [key, selector] of pairs) {
    const node = page.locator(selector).filter({ visible: true }).first();
    if (!(await node.count())) continue;
    values[key] = await node.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return {
        x: r.x,
        y: r.y,
        width: r.width,
        height: r.height,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        radius: s.borderRadius,
        overflowY: s.overflowY,
      };
    });
  }
  return values;
}
const results = [];
const browser = await chromium.launch();
try {
  for (const [width, height] of [
    [375, 667],
    [390, 844],
    [1366, 768],
    [1440, 900],
  ]) {
    const mobile = width < 768;
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: "no-preference",
    });
    try {
      const page = await context.newPage();
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.locator("html[data-shop-ready=true] main").waitFor();
      await page.evaluate(() => document.fonts.ready);
      const record = {
        width,
        height,
        profile: "Playwright Chromium, эмуляция",
        header: await geometry(page, inputs),
      };
      await page.screenshot({ path: join(directory, width + "-header.png") });
      if (mobile) {
        const burger = page
          .getByRole("button", { name: /Открыть меню|Закрыть меню/ })
          .filter({ visible: true })
          .first();
        await burger.click();
        await page.waitForTimeout(700);
        record.menu = await geometry(page, [
          [
            "panel",
            ".menu-dialog, .mobile-menu-panel, [class*=menu-panel], [role=dialog]",
          ],
          ["body", ".menu-body, .menu-dialog nav, [class*=menu-panel] nav"],
          [
            "duplicateSearch",
            ".menu-dialog .searchbox, [class*=menu-panel] .searchbox",
          ],
          ["header", ".site-head"],
          [
            "nav",
            ".menu-dialog nav, [class*=menu-panel] nav, #mobile-menu nav",
          ],
        ]);
        record.menuControls = await page.locator("body").evaluate((el) => ({
          about: [...el.querySelectorAll('a[href="/about"]')].filter(
            (a) => a.getBoundingClientRect().width > 0,
          ).length,
          scrollY: window.scrollY,
          headerHit:
            document.elementFromPoint(343, 22)?.closest("header") !== null,
        }));
        await page.screenshot({ path: join(directory, width + "-menu.png") });
        const dismiss = page
          .getByRole("button", { name: /Закрыть меню|Закрыть/ })
          .filter({ visible: true })
          .first();
        if (await dismiss.count()) await dismiss.click();
        else await page.keyboard.press("Escape");
        await page.waitForTimeout(450);
      }
      const search = page
        .getByRole("combobox", { name: /Поиск/ })
        .filter({ visible: true })
        .first();
      const any = page
        .getByLabel("Поиск по магазину", { exact: true })
        .filter({ visible: true })
        .first();
      if (await search.count()) await search.click();
      else await any.click();
      const field = page.locator("input:focus");
      await field.fill("пакет");
      await page
        .getByRole("option")
        .first()
        .waitFor({ timeout: 5000 })
        .catch(() => {});
      await page.waitForTimeout(400);
      record.suggestions = await geometry(page, [
        ["overlay", ".search-screen, .suggest"],
        ["field", ".search-screen-head, .site-head .searchbox"],
        ["viewport", ".search-screen-body, .suggest .search-options"],
        ["firstRow", ".result-option:has(img)"],
        ["image", ".result-option img"],
        ["package", ".result-option:has(img) small"],
        ["price", ".result-option:has(img) b"],
      ]);
      record.realSuggestions = await page.getByRole("option").count();
      await page.screenshot({ path: join(directory, width + "-search.png") });
      results.push(record);
      await writeFile(
        join(directory, "geometry.json"),
        JSON.stringify({ base, results }, null, 2) + "\n",
      );
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
