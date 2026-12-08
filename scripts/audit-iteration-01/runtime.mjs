import { createRequire } from "node:module";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { pathToFileURL } from "node:url";

export const repo = process.cwd();
const require = createRequire(resolve(repo, "package.json"));
export const { chromium } = require("@playwright/test");
export const sharp = require("sharp");
export const { makeFixture, seed, demoOrder } = await import(
  pathToFileURL(resolve(repo, "scripts/qa-fixture.mjs")).href
);
export const base = new URL(process.env.TEST_URL ?? "http://127.0.0.1:4369")
  .origin;
if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname)) {
  throw Error(
    "Сценарии создают демонстрационный заказ. Укажите адрес локальной сборки.",
  );
}
export const out = resolve(process.env.AUDIT_DIR ?? "docs/audit");
export const phase = process.env.AUDIT_PHASE ?? "after";
if (!["before", "after"].includes(phase))
  throw Error("AUDIT_PHASE = before или after");
export const articlePath = "/articles/kak-vybrat-razmer-puzyrchatogo-paketa";
export const fixture = await Promise.all([0, 1, 2].map(makeFixture));
export const readJson = async (path) =>
  JSON.parse(await readFile(path, "utf8"));
export async function saveJson(path, value) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(value, null, 2) + "\n");
}
export function profile(width, height, options = {}) {
  return {
    viewport: { width, height },
    deviceScaleFactor: 1,
    isMobile: width < 768,
    hasTouch: width < 1200,
    reducedMotion: "reduce",
    ...options,
  };
}
export async function prepare(page, route, cart = false) {
  await page.goto(base + "/robots.txt");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  if (cart) await seed(page, fixture);
  const response = await page.goto(base + route, {
    waitUntil: "domcontentloaded",
  });
  if (
    !response ||
    (route.includes("nesuschestv") ? response.status() !== 404 : !response.ok())
  ) {
    throw Error("HTTP " + response?.status() + " " + route);
  }
  await page.locator("html[data-shop-ready=true] main").waitFor();
  if (route === "/cart") {
    await page
      .locator(cart ? ".ck-line" : ".ck-empty")
      .first()
      .waitFor();
    if (cart && (await page.locator(".ck-line").count()) !== fixture.length)
      throw Error("Корзина заполнена не полностью");
  }
  if (route === "/articles") await page.locator(".ed-card").first().waitFor();
  if (route.startsWith("/articles/")) await page.locator("main h1").waitFor();
  await page.evaluate(() => document.fonts.ready);
}
export async function readyImages(page) {
  await page.evaluate(async () => {
    const images = [...document.images];
    for (const img of images) img.loading = "eager";
    await Promise.all(images.map((i) => i.decode().catch(() => undefined)));
    await new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(done)),
    );
  });
}
export const technicalRoutes = [
  "catalog",
  "product",
  "cart",
  "article",
  "error",
].map((kind) => ["state-" + kind, "/dev/ui/states?kind=" + kind]);
export async function routes() {
  const values = await Promise.all(
    ["categories", "products"].map((s) =>
      readJson("src/data/mock/" + s + ".json"),
    ),
  );
  const articles = (await readdir("src/content/articles"))
    .filter((n) => n.endsWith(".mdx"))
    .map((n) => n.slice(0, -4));
  const success = await demoOrder(base, fixture[0]);
  return [
    ["home", "/"],
    ["catalog", "/catalog"],
    ...values[0].map((c) => ["catalog-" + c.slug, "/catalog/" + c.slug]),
    ...values[1].map((p) => ["product-" + p.slug, "/product/" + p.slug]),
    ["calculator", "/calculator"],
    ["articles", "/articles"],
    ...articles.map((a) => ["articles-" + a, "/articles/" + a]),
    ["wholesale", "/wholesale"],
    ["search", "/search?q=скотч"],
    ["empty-search", "/search?q=ыыыыыррр"],
    ["privacy", "/privacy"],
    ["personal-data", "/personal-data"],
    ["offer", "/offer"],
    ["empty-cart", "/cart"],
    ["checkout", "/cart", true],
    ["order-success", "/order/success/" + success],
    ["404", "/nesuschestvuyuschaya-stranitsa"],
    ["ui", "/dev/ui"],
  ];
}
export async function choose(page, group, text) {
  await page
    .getByRole("group", { name: group, exact: true })
    .locator("label")
    .filter({ hasText: text })
    .click();
}
export async function swipe(page, row, fraction, fromRight = true) {
  await row.scrollIntoViewIfNeeded();
  const r = await row.boundingBox();
  if (!r) throw Error("Не видна строка или галерея для свайпа");
  const x = r.x + (fromRight ? r.width - 16 : 16);
  const y = r.y + r.height / 2;
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let i = 1; i <= 9; i++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [
          {
            x: x + ((fromRight ? -1 : 1) * fraction * r.width * i) / 9,
            y,
          },
        ],
      });
      await page.waitForTimeout(22);
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } finally {
    await cdp.detach();
  }
}
export function pkg(name) {
  return require.resolve(name);
}
