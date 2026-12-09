import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const [origin, phase] = process.argv.slice(2);
if (
  new URL(origin).hostname !== "127.0.0.1" ||
  !["before", "after"].includes(phase)
)
  throw Error("Use a local review server and before/after");
const out = path.resolve("docs/review/iteration-05", phase);
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
try {
  for (const width of process.env.REVIEW_WIDTH
    ? [Number(process.env.REVIEW_WIDTH)]
    : [390, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 390 ? 844 : 900 },
      reducedMotion: "no-preference",
    });
    try {
      const pg = await context.newPage();
      pg.setDefaultTimeout(10000);
      async function go(route) {
        await pg.goto(origin + route);
        await pg
          .locator("html[data-shop-ready=true]")
          .waitFor({ state: "attached" });
        await pg.evaluate(() => document.fonts.ready.then(() => undefined));
      }
      async function shot(id, el, center = false) {
        if (el) {
          await el.scrollIntoViewIfNeeded();
          if (center)
            await el.evaluate((n) =>
              n.scrollIntoView({ block: "center", behavior: "instant" }),
            );
        }
        if (id !== "E1") await pg.waitForTimeout(500);
        await pg.screenshot({
          path: path.join(out, id + "-" + width + ".jpg"),
          quality: 84,
        });
        console.log(width, phase, id);
      }
      await go("/");
      await shot("C1", pg.locator(".hero-carousel"));
      if (phase === "after") {
        const promo = pg.locator(".hero-slide").filter({ hasText: "Промокод" });
        if (await promo.count()) {
          const index = await promo.evaluate((el) =>
            [...el.parentElement.children].indexOf(el),
          );
          if (
            await pg
              .locator(".hero-carousel .slide-dots button")
              .nth(index)
              .isVisible()
          )
            await pg
              .locator(".hero-carousel .slide-dots button")
              .nth(index)
              .click();
          else
            await pg.waitForFunction(
              () =>
                document
                  .querySelector('.hero-slide[aria-hidden="false"]')
                  ?.textContent?.includes("Промокод"),
              {},
              { timeout: 32000 },
            );
          await pg.waitForFunction(() => {
            const slide = document.querySelector(
              '.hero-slide[aria-hidden="false"]',
            );
            const window = document.querySelector(".hero-window");
            if (!slide?.textContent?.includes("Промокод") || !window)
              return false;
            const a = slide.getBoundingClientRect(),
              b = window.getBoundingClientRect();
            return Math.abs(a.x + a.width / 2 - b.x - b.width / 2) < 3;
          });
          await shot("C1-promo", pg.locator(".hero-carousel"));
          await context.grantPermissions(
            ["clipboard-read", "clipboard-write"],
            { origin },
          );
          await promo
            .getByRole("button", { name: "Скопировать промокод" })
            .click();
          await promo
            .getByRole("button", { name: "Скопировано", exact: true })
            .waitFor();
          if (
            (await pg.evaluate(() => navigator.clipboard.readText())) !== "PAK2"
          )
            throw Error("Проверка кода PAK2");
          await shot("C1-copied", pg.locator(".hero-carousel"));
        }
      }
      await shot("C2", pg.locator(".cat-tiles"), true);
      await go("/catalog/teploizolyaciya");
      await shot("D3", pg.locator(".category-hero"));
      await shot("D4", pg.locator(".category-hero").first());
      await go("/catalog/paket-vpp");
      const card = pg.locator(".product-grid .product-card").first();
      await card.hover();
      await pg.waitForTimeout(300);
      await shot("D1", card, true);
      await shot("D2", card.locator(".card-pack"));
      const sort = pg.getByRole("button", { name: /^Сортировка/ });
      await sort.click();
      await pg
        .getByRole("dialog")
        .getByRole("button", { name: "Сначала дешевле" })
        .click();
      await sort.click();
      await pg
        .getByRole("dialog")
        .getByRole("button", { name: "Сначала дешевле" })
        .hover();
      await shot("D5", pg.getByRole("dialog"));
      await pg.keyboard.press("Escape");
      await pg
        .getByRole("button", { name: "Прозрачный", exact: true })
        .first()
        .click();
      await shot("D6", pg.locator(".applied-filters").first(), true);
      await go("/catalog/zip-pakety");
      await pg
        .getByRole("button", { name: /Узнать\sо\sпоступлении/i })
        .first()
        .click();
      await shot("D7", pg.getByRole("dialog"));
      await go("/catalog/paket-vpp");
      await pg.locator(".product-grid .product-card h3 a").first().click();
      await pg.locator(".product-page").last().waitFor();
      await shot("E1", pg.locator(".product-page .gallery").last());
      await shot("E2", pg.locator(".product-page .gallery").last());
      await pg
        .getByRole("button", { name: "Открыть фотографии товара" })
        .filter({ visible: true })
        .first()
        .click();
      await pg.getByRole("dialog", { name: "Фотографии товара" }).waitFor();
      await shot("E3");
      await pg
        .getByRole("dialog")
        .getByRole("button", { name: "Закрыть", exact: true })
        .click();
      const product = pg.locator(".product-page").last();
      const purchase = product.locator(
        width === 390 ? ".product-buy-bar" : ".detail-actions",
      );
      await purchase
        .getByRole("button", { name: "Добавить в корзину", exact: true })
        .click();
      const plus = purchase.getByRole("button", {
        name: "Увеличить количество",
      });
      await plus.waitFor();
      const count = purchase.getByLabel("Количество упаковок", { exact: true });
      if (await count.isVisible()) {
        await count.fill("10");
        await count.press("Enter");
      } else {
        for (let j = 1; j < 10; j++) await plus.click();
      }
      const tags = pg.locator(".product-page .product-tier-tags").last();
      await shot("E4", tags, true);
      if (await count.isVisible()) {
        await count.fill("");
        await count.press("Enter");
      } else {
        // Devices that hide the quantity input use the touch stepper.
        const minus = purchase
          .getByRole("button", { name: "Уменьшить количество" })
          .filter({ visible: true })
          .first();
        for (let j = 0; j < 10; j++) await minus.click();
      }
      if (phase === "after")
        await purchase
          .getByRole("button", { name: "Добавить в корзину", exact: true })
          .waitFor();
      await shot("E5");
      await shot("E6", pg.locator(".product-page .certificates").last(), true);
      await go("/articles");
      await shot("G3", pg.locator(".ed-card").first(), true);
      await pg.locator(".ed-filter-icon").click();
      await pg.getByRole("dialog").waitFor();
      if (phase === "after") {
        const choices = pg.locator(".ed-options button[aria-pressed]");
        await choices.nth(0).click();
        await choices.nth(1).click();
        await shot("G1");
        await pg
          .getByRole("button", { name: "Применить", exact: true })
          .click();
        await pg.locator(".ed-applied .chip").nth(1).waitFor();
        await shot("G1-applied", pg.locator(".ed-applied"));
      } else {
        await shot("G1");
      }
      await go("/articles/kak-vybrat-razmer-puzyrchatogo-paketa");
      const mobileToc = pg.locator(".ed-toc-mobile");
      if (width === 390 && (await mobileToc.isVisible()))
        await shot("G2", mobileToc, true);
      else {
        await pg.evaluate(() =>
          window.scrollTo({ top: innerHeight * 1.4, behavior: "instant" }),
        );
        if (phase === "after" && width === 390)
          await pg.locator(".reading-strip").waitFor();
        await shot("G2");
      }
      const meta = {};
      for (const route of ["/offer", "/privacy", "/personal-data"]) {
        await go(route);
        meta[route] = await pg
          .locator('meta[property="og:image"]')
          .evaluateAll((els) => els.map((el) => el.content));
        if (route === "/offer") {
          await shot("I1");
          await shot("I2");
        }
      }
      await writeFile(
        path.join(out, "I2-" + width + ".json"),
        JSON.stringify(meta, null, 2) + "\n",
      );
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
