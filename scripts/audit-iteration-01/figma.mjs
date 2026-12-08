import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  articlePath,
  chromium,
  choose,
  out,
  phase,
  prepare,
  profile,
  readJson,
  readyImages,
  saveJson,
  sharp,
  swipe,
} from "./runtime.mjs";

const reference = await readJson("scripts/figma-reference.json");
const live = await readJson(
  fileURLToPath(new URL("./figma-frames.json", import.meta.url)),
);
const blockReferences = await readJson(
  fileURLToPath(new URL("./figma-blocks.json", import.meta.url)),
);
const root = join(out, phase, "figma");
const geometry = [];
const blockGeometry = [];
const frames = [];
await mkdir(root, { recursive: true });
const routeFor = {
  home: "/",
  menu: "/",
  "catalog-paket-vpp": "/catalog/paket-vpp",
  "product-paket-vpp": "/product/paket-vpp",
  articles: "/articles",
  "articles-kak-vybrat-razmer-puzyrchatogo-paketa": articlePath,
};
async function state(page, frame) {
  const { id, shot } = frame;
  const pickDelivery = (text) => choose(page, "Способ получения", text);
  const pickPayment = (text) => choose(page, "Способы оплаты", text);
  const click = (name) =>
    page
      .getByRole("button", { name })
      .filter({ visible: true })
      .first()
      .click();
  if (shot === "menu") {
    await click(/Открыть меню|Открыть каталог/);
    return;
  }
  if (routeFor[shot]) return;
  if (
    [
      "pickup-invoice",
      "promo",
      "map-filter",
      "carrier",
      "points",
      "swipe",
      "cart-scroll",
    ].includes(shot)
  ) {
    await pickDelivery("ПВЗ");
    await pickPayment("Счёт");
  }
  if (shot === "factory-card" || shot === "checkout" || shot === "factory") {
    await pickDelivery("Самовывоз");
    await pickPayment("По карте");
  }
  if (shot.startsWith("courier-")) {
    await pickDelivery("Доставка");
    await pickPayment(shot === "courier-sbp" ? "СБП" : "Наличными");
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  if (shot === "promo") {
    await click(/Промокод/);
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  if (shot === "swipe") {
    const index = id === "390:42297" ? 0 : 1;
    await swipe(page, page.locator(".ck-line-front").nth(index), 0.32);
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  if (shot === "cart-scroll") await page.evaluate(() => window.scrollBy(0, 57));
  if (shot === "factory") await click(/Адрес завода/);
  if (shot === "carrier" || shot === "points")
    await click(/Адрес пункта выдачи|Адрес ПВЗ/);
  if (shot === "map-filter") await click(/Фильтр служб доставки/);
}
async function rect(page, selector) {
  const first = page.locator(selector).first();
  if (!(await first.count())) return null;
  return first
    .evaluate((el) => {
      const b = el.getBoundingClientRect();
      return { x: b.x + scrollX, y: b.y + scrollY, w: b.width, h: b.height };
    })
    .catch(() => null);
}
function deltas(expected, actual, axes) {
  return (
    actual &&
    Object.fromEntries(
      [...axes].map((k) => [
        k,
        Math.round((actual[k] - expected[k]) * 100) / 100,
      ]),
    )
  );
}
const browser = await chromium.launch();
try {
  await Promise.all(
    [390, 1440].map(async (w) => {
      for (const f of reference.frames.filter((frame) => frame.w === w)) {
        const design = live.find((v) => v.id === f.id);
        if (!design || design.w !== f.w || design.h !== f.h)
          throw Error("Размер исходного фрейма изменился: " + f.id);
        const h = w === 1440 ? 900 : f.h === 848 ? 848 : 844;
        const context = await browser.newContext(profile(w, h));
        try {
          const page = await context.newPage();
          page.setDefaultTimeout(7500);
          const route = routeFor[f.shot] ?? "/cart";
          const pageErrors = [];
          page.on("pageerror", (error) => pageErrors.push(String(error)));
          await prepare(page, route, route === "/cart");
          await readyImages(page);
          await state(page, f);
          await page.waitForTimeout(300);
          const key = f.id.replace(":", "-");
          const full = f.shot !== "cart-scroll" && f.h !== 848;
          const filename = key + ".webp";
          await sharp(
            await page.screenshot({
              fullPage: full,
              animations: "disabled",
              timeout: 30000,
            }),
          )
            .webp({ quality: 86, effort: 3 })
            .toFile(join(root, filename));
          if (full && ["menu", "factory", "map-filter"].includes(f.shot)) {
            await sharp(await page.screenshot({ animations: "disabled" }))
              .webp({ quality: 86 })
              .toFile(join(root, key + "-viewport.webp"));
          }
          const facts = await page.evaluate(() => ({
            scrollY,
            height: document.documentElement.scrollHeight,
            dialog: document
              .querySelector('[role="dialog"]')
              ?.getAttribute("aria-labelledby")
              ? document.getElementById(
                  document
                    .querySelector('[role="dialog"]')
                    .getAttribute("aria-labelledby"),
                )?.textContent
              : null,
            lines: document.querySelectorAll(".ck-line").length,
            delivery: document.querySelector('input[name="delivery"]:checked')
              ?.value,
            payment: document.querySelector('input[name="payment"]:checked')
              ?.value,
            offsets: [...document.querySelectorAll(".ck-line-front")].map(
              (el) => getComputedStyle(el).transform,
            ),
          }));
          frames.push({
            ...f,
            file: filename,
            fullPage: full,
            pageErrors,
            ...facts,
          });
          for (const a of reference.anchors.filter(
            (a) => a.width === w && a.path === route,
          )) {
            const actual = await rect(page, a.selector);
            geometry.push({
              frame: f.id,
              block: a.selector,
              node: a.id,
              axes: a.axes,
              expected: a.expected,
              actual,
              delta: deltas(a.expected, actual, a.axes),
            });
          }
          for (const row of blockReferences.filter(
            (row) => row.frame === f.id,
          )) {
            const actual = await rect(page, row.selector);
            blockGeometry.push({
              ...row,
              actual,
              delta: deltas(row.expected, actual, row.axes),
            });
          }
          const modal = await rect(page, '[role="dialog"]');
          if (modal) {
            const b = design.blocks.at(-1);
            if (
              b &&
              ["factory", "menu", "points", "carrier"].includes(f.shot)
            ) {
              geometry.push({
                frame: f.id,
                block: "Открытая панель",
                node: b.id,
                axes: "xywh",
                expected: b,
                actual: modal,
                delta: deltas(b, modal, "xywh"),
              });
            }
          }
          const foot = design.blocks.find((b) => b.name === "Frame 247");
          if (foot) {
            const actual = await rect(page, "footer");
            geometry.push({
              frame: f.id,
              block: "Футер",
              node: foot.id,
              axes: "xywh",
              expected: foot,
              actual,
              delta: deltas(foot, actual, "xywh"),
            });
          }
          if (phase === "after" && f.id === "390:45381") {
            await page.evaluate(() =>
              scrollTo({ top: 600, behavior: "instant" }),
            );
            await page.locator(".product-sticky").waitFor({ state: "visible" });
            await page.waitForTimeout(300);
            await sharp(await page.screenshot({ animations: "disabled" }))
              .webp({ quality: 86 })
              .toFile(join(root, key + "-scrolled-viewport.webp"));
          }
        } catch (error) {
          frames.push({
            ...f,
            error: String(error).split("\n").slice(0, 3).join(" "),
          });
        } finally {
          await context.close();
        }
      }
    }),
  );
} finally {
  await browser.close();
}
frames.sort((a, b) => a.id.localeCompare(b.id));
await saveJson(join(root, "frames.json"), frames);
await saveJson(
  join(root, "block-geometry.json"),
  blockGeometry.sort((a, b) => a.frame.localeCompare(b.frame)),
);
await saveJson(
  join(root, "geometry.json"),
  geometry.sort((a, b) => a.frame.localeCompare(b.frame)),
);
const failures = frames.filter((f) => f.error || f.pageErrors?.length);
console.log(
  frames.length +
    " фреймов, " +
    (geometry.length + blockGeometry.length) +
    " замеров, ошибок " +
    failures.length,
);
if (failures.length) {
  console.log(failures);
  process.exitCode = 1;
}
