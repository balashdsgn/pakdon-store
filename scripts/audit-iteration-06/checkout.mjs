import { chromium } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const [origin, phase] = process.argv.slice(2);
if (
  new URL(origin).hostname !== "127.0.0.1" ||
  !["before", "after"].includes(phase)
)
  throw Error("Use a local review server and before/after");
const out = path.resolve("docs/review/iteration-06", phase);
await mkdir(out, { recursive: true });
const products = JSON.parse(
  await readFile("src/data/mock/products.json", "utf8"),
);
const lines = products
  .flatMap((p) =>
    p.variants
      .filter((v) => v.available)
      .slice(0, 2)
      .map((v) => ({
        id: v.id,
        productId: p.id,
        variantId: v.id,
        article: v.article,
        name: v.name,
        image: (v.images[0] ?? p.images[0]).src,
        pricePerUnit: v.pricePerUnit,
        packQty: v.packQty,
        packs: 1,
        unit: p.unit,
        externalId1C: null,
        variantExternalId1C: null,
        priceTiers: p.priceTiers,
      })),
  )
  .slice(0, 15);
const browser = await chromium.launch();
try {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 390 ? 844 : 900 },
      reducedMotion: "reduce",
    });
    try {
      const page = await context.newPage();
      await page.addInitScript(
        (lines) =>
          localStorage.setItem(
            "pad-shop-cart-v1",
            JSON.stringify({ state: { lines }, version: 0 }),
          ),
        width === 390 ? lines.slice(0, 3) : lines,
      );
      await page.goto(origin + "/cart");
      await page.locator(".ck-lines .ck-line").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      const snap = async (id, element) => {
        if (element)
          await element.evaluate((el) =>
            el.scrollIntoView({ block: "center", behavior: "instant" }),
          );
        await page.locator(".ck-pins img").evaluateAll(async (images) => {
          await Promise.all(images.map(image => image.decode()));
        });
        await page.screenshot({
          path: path.join(out, `${id}-${width}.jpg`),
          quality: 87,
        });
      };
      const summary = page.locator(".ck-summary"),
        items = summary.locator(".ck-lines");
      if (width === 1440)
        await items.evaluate((el) =>
          el.scrollTo({ top: el.scrollHeight * 0.42, behavior: "instant" }),
        );
      const measurements = await items.evaluate((el) => ({
        inset:
          el.parentElement.getBoundingClientRect().right -
          el.getBoundingClientRect().right,
        thumb: getComputedStyle(el, "::-webkit-scrollbar").width,
        color: getComputedStyle(el, "::-webkit-scrollbar-thumb")
          .backgroundColor,
        track: getComputedStyle(el, "::-webkit-scrollbar-track")
          .backgroundColor,
        scroll: el.scrollTop,
        total: el.scrollHeight,
        height: el.clientHeight,
      }));
      if (
        width === 1440 &&
        phase === "after" &&
        (Math.abs(measurements.inset - 4) > 1 ||
          measurements.thumb !== "4px" ||
          !measurements.scroll)
      )
        throw Error(JSON.stringify(measurements));
      await snap("11-scrollbar", width === 390 ? summary.locator("h2") : null);
      const map = page.getByRole("region", { name: "Карта адресов" }).first();
      await snap("12-factory", map);
      if (phase === "after")
        await map.locator('img[src$="map-pin-factory-2x.webp"]').waitFor();
      const addresses = page
        .getByRole("button", { name: /^Адрес\sзавода/ })
        .first();
      await addresses.click();
      const dialog = page.getByRole("dialog");
      await dialog.locator('.ck-location [role="radio"][data-state="checked"]').waitFor();
      const selection = await dialog
        .locator(".ck-location")
        .evaluateAll((rows) =>
          rows.map((row) => ({
            selected: Boolean(row.querySelector("[data-state=checked]")),
            shadow: getComputedStyle(row).boxShadow,
            border: getComputedStyle(row).borderInlineStartWidth,
            background: getComputedStyle(row).backgroundColor,
          })),
        );
      if (
        phase === "after" &&
        !selection.every(
          (row) =>
            row.shadow === "none" &&
            row.border === "0px" &&
            row.background === selection[0].background,
        )
      )
        throw Error(JSON.stringify(selection));
      await snap("13-address", dialog);
      await dialog
        .getByRole("button", { name: "Закрыть", exact: true })
        .click();
      await dialog.waitFor({ state: "detached" });
      await page
        .getByRole("group", { name: "Способ получения", exact: true })
        .locator("label")
        .filter({ hasText: "ПВЗ" })
        .click();
      const cdek = map.getByRole("button", { name: /^СДЭК,/ }).first();
      await cdek.waitFor();
      await snap("12-pickup", map);
      const images = await map
        .locator(".ck-pin img")
        .evaluateAll((imgs) =>
          imgs.map((img) => ({
            src: img.getAttribute("src"),
            loaded: img.complete && !!img.naturalWidth,
          })),
        );
      if (
        phase === "after" &&
        (images.length !== 3 || images.some((i) => !i.loaded))
      )
        throw Error(JSON.stringify(images));
      await cdek.click();
      await map.getByRole("button", { name: "Заберу здесь" }).click();
      if (phase === "after")
        await map.locator('.ck-pin.selected[data-asset="cdek"]').waitFor();
      await snap("12-selected", map);
      await page
        .getByRole("button", { name: /^Адрес\sпункта\sвыдачи/ })
        .first()
        .click();
      await dialog.locator('.ck-location [role="radio"][data-state="checked"]').waitFor();
      await snap("13-pickup-address", dialog);
      await writeFile(
        path.join(out, `checkout-${width}.json`),
        JSON.stringify({ measurements, selection, images }, null, 2) + "\n",
      );
      console.log(width, phase, measurements, images);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
