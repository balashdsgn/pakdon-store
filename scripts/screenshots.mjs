import { chromium } from "@playwright/test";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { makeFixture, seed, demoOrder } from "./qa-fixture.mjs";
const base = process.env.TEST_URL ?? "http://127.0.0.1:4368",
  dir = process.env.SHOT_DIR ?? "docs/screenshots";
const filter = process.env.SHOT_FILTER
  ? new RegExp(process.env.SHOT_FILTER)
  : null;
const line = await makeFixture();
const cartLines = await Promise.all([0, 1, 2].map(makeFixture));
const categories = JSON.parse(
    await readFile("src/data/mock/categories.json", "utf8"),
  ),
  products = JSON.parse(await readFile("src/data/mock/products.json", "utf8")),
  articles = (await readdir("src/content/articles"))
    .filter((n) => n.endsWith(".mdx"))
    .map((n) => n.slice(0, -4));
const includeOrder =
  !filter ||
  [375, 390, 768, 1024, 1440, 1920].some((w) =>
    filter.test("order-success@" + w),
  );
const success = includeOrder ? await demoOrder(base, line) : "";
const key = (path) =>
  path === "/" ? "home" : path.replace(/^\//, "").replace(/[^a-z0-9-]+/g, "-");
const pages = [
  ["Главная", "/"],
  ["Каталог", "/catalog"],
  ...categories.map((c) => [c.name, "/catalog/" + c.slug]),
  ...products.map((p) => [p.name, "/product/" + p.slug]),
  ["Калькулятор", "/calculator"],
  ["Статьи", "/articles"],
  ...articles.map((a) => [a, "/articles/" + a]),
  ["Опт (раздел на паузе)", "/wholesale"],
  ["О компании (раздел на паузе)", "/about"],
  ["Результаты поиска", "/search?q=скотч", "search"],
  ["Пустой поиск", "/search?q=ыыыыыррр", "empty-search"],
  ["Политика", "/privacy"],
  ["Согласие", "/personal-data"],
  ["Оферта", "/offer"],
  ["Пустая корзина", "/cart", "empty-cart"],
  ["Оформление", "/cart", "checkout"],
  ["Успех заказа", "/order/success/" + success, "order-success"],
  ["Страница 404", "/nesuschestvuyuschaya-stranitsa", "404"],
  ["Компоненты", "/dev/ui", "ui"],
];
const states = [
  ["Личный кабинет", "/", "account"],
  ["Заявка на отсрочку", "/", "lead"],
  ["Успех заявки", "/", "lead-success"],
  ["Кнопка чата с консультантом", "/", "chat"],
  ["Меню каталога", "/", "menu"],
  ["Реквизиты", "/", "company"],
  ["Сортировка", "/catalog/paket-vpp", "sort"],
  ["Фильтры", "/catalog/paket-vpp", "filters"],
  ["Нет подходящих товаров", "/catalog/paket-vpp?maxPrice=0.01", "no-products"],
  ["Увеличенная фотография", "/product/paket-vpp", "gallery"],
  ["Выбор завода", "/cart", "factory"],
  ["Служба доставки", "/cart", "carrier"],
  ["Пункты выдачи", "/cart", "points"],
  ["Промокод", "/cart", "promo"],
  ["Оформление по счёту", "/cart", "invoice"],
  ["Доставка курьером", "/cart", "courier"],
  ["ПВЗ и оплата по счёту", "/cart", "pickup-invoice"],
  ["Самовывоз и оплата картой", "/cart", "factory-card"],
  ["Доставка и СБП", "/cart", "courier-sbp"],
  ["Доставка и наличные", "/cart", "courier-cash"],
  ["Удаление свайпом", "/cart", "swipe"],
  ["Оформление после прокрутки", "/cart", "cart-scroll"],
  ["Фильтр карты", "/cart", "map-filter"],
  [
    "Карточка после прокрутки до условий покупки",
    "/product/paket-vpp",
    "product-sticky",
  ],
  ["Неверный промокод", "/cart", "promo-invalid"],
  [
    "Товар под заказ",
    (() => {
      const family = products.find((p) => p.variants.some((v) => !v.available));
      return family
        ? "/product/" +
            family.slug +
            "?v=" +
            family.variants.find((v) => !v.available).id
        : "/dev/ui";
    })(),
    "unavailable",
  ],
  ["Ошибка сервера", "/dev/ui/states?kind=error", "server-error"],
  ["Загрузка каталога", "/dev/ui/states?kind=catalog", "loading-catalog"],
  ["Загрузка товара", "/dev/ui/states?kind=product", "loading-product"],
  ["Загрузка статьи", "/dev/ui/states?kind=article", "loading-article"],
  ["Загрузка корзины", "/dev/ui/states?kind=cart", "loading-cart"],
];
const sizes = [
  [375, 812],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
];
const all = [],
  failed = [],
  attempted = new Set();

async function setup(page, id) {
  const button = (name) =>
    page
      .getByRole("button", { name, exact: true })
      .filter({ visible: true })
      .first();
  const pick = (group, text) =>
    page
      .getByRole("group", { name: group, exact: true })
      .locator("label")
      .filter({ hasText: text })
      .click();
  const payment = {
    "pickup-invoice": "Счёт",
    "factory-card": "По карте",
    "courier-sbp": "СБП",
    "courier-cash": "Наличными",
  }[id];
  if (payment) {
    await pick(
      "Способ получения",
      id === "pickup-invoice"
        ? "ПВЗ"
        : id === "factory-card"
          ? "Самовывоз"
          : "Доставка",
    );
    await pick("Способы оплаты", payment);
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  if (id === "cart-scroll") await page.evaluate(() => window.scrollTo(0, 590));
  if (id === "product-sticky") {
    await page
      .locator(".detail-actions")
      .evaluate((el) =>
        window.scrollTo(0, el.getBoundingClientRect().bottom + scrollY + 180),
      );
    if (page.viewportSize().width < 768)
      await page.locator(".product-bottom .product-buy-bar").waitFor();
  }
  if (id === "map-filter") {
    await pick("Способ получения", "ПВЗ");
    await page.locator("#ck-pointId").click();
    await page.locator(".ck-destination .ck-map").waitFor();
  }
  if (id === "promo-invalid") {
    await button("Промокод").click();
    await page.getByRole("textbox", { name: "Введите промокод" }).fill("BAD");
    await button("Применить промокод").click();
    await page.getByText("Промокод не найден или истёк").waitFor();
    await page.locator(".ck-promo").evaluate((el) => {
      const top = Math.max(0, scrollY + el.getBoundingClientRect().top - 100);
      scrollTo({ top, behavior: "instant" });
    });
  }
  if (id === "swipe") {
    const row = page.locator(".ck-line-front").first();
    await row.scrollIntoViewIfNeeded();
    const rect = await row.boundingBox();
    const cdp = await page.context().newCDPSession(page);
    try {
      const x = rect.x + rect.width - 16,
        y = rect.y + rect.height / 2;
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x - 110, y }],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    } finally {
      await cdp.detach();
    }
  }
  if (id === "account") {
    await button("Личный кабинет").click();
    await page
      .getByRole("dialog")
      .getByRole("heading", { name: /Личный кабинет скоро появится/ })
      .waitFor();
  }
  if (id === "chat") await button("Чат с консультантом").waitFor();
  if (id === "menu") await button("Открыть меню").click();
  if (id === "company")
    await page.getByRole("button", { name: /ИНН 612/ }).click();
  if (id === "lead" || id === "lead-success") {
    await page.locator(".home-stack > .promo-finance .btn").click();
    await page
      .getByRole("dialog", { name: "Отсрочка 0% до 30 дней" })
      .waitFor();
    if (id === "lead-success") {
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel("Имя", { exact: true }).fill("Покупатель Демо");
      await dialog.locator("input[type=tel]").fill("79991234567");
      await dialog.getByRole("checkbox").check();
      await dialog.getByRole("button", { name: "Отправить заявку" }).click();
      await dialog
        .getByRole("heading", { name: "Спасибо за заявку!" })
        .waitFor();
    }
  }
  if (id === "sort") {
    await page.getByRole("button", { name: /^Сортировка:/ }).click();
    await page.locator(".sort-options button").first().waitFor();
  }
  if (id === "filters") {
    await button("Фильтры").click();
    await page.locator(".filter-form fieldset").first().waitFor();
  }
  if (id === "no-products")
    await page
      .getByRole("heading", { name: "Нет товаров с такими фильтрами" })
      .waitFor();
  if (id === "gallery") await button("Открыть фотографии товара").click();
  if (id === "factory") await page.locator("#ck-factoryId").click();
  if (id === "carrier" || id === "points") {
    await pick("Способ получения", "ПВЗ");
    await page.locator("#ck-pointId").click();
    const modal = page.getByRole("dialog", { name: "Выбрать ПВЗ" });
    await modal
      .getByRole("button", {
        name: id === "carrier" ? /Служба доставки/ : /Адрес ПВЗ/,
      })
      .click();
    await modal.getByRole("radiogroup").waitFor();
  }
  if (id === "promo") {
    await button("Промокод").click();
    await page.getByRole("textbox", { name: "Введите промокод" }).waitFor();
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  }
  if (id === "invoice") await pick("Способы оплаты", "Счёт");
  if (id === "courier") await pick("Способ получения", "Доставка");
}
async function capture(browser, w, h) {
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    isMobile: w < 768,
    hasTouch: w < 1200,
    reducedMotion: "reduce",
  });
  const pg = await context.newPage();
  pg.setDefaultTimeout(12000);
  const errors = [];
  pg.on("pageerror", (e) => errors.push(String(e)));
  try {
    for (const entry of [...pages, ...states]) {
      const [label, path, tag] = entry,
        id = tag ?? key(path),
        state = states.includes(entry);
      if (id === "menu" && w >= 1200) continue;
      if (filter && !filter.test(id + "@" + w)) continue;
      if (state && w === 1920) continue;
      if (id === "swipe" && w >= 768) continue;
      attempted.add(id + "@" + w);
      const sub = (w === 768 || w === 1024 ? "tablet/" : "") + w;
      const file = sub + "/" + id + ".webp";
      try {
        await pg.goto(base + "/robots.txt");
        await pg.evaluate(() => {
          localStorage.clear();
          sessionStorage.clear();
        });
        if (path === "/cart" && id !== "empty-cart") await seed(pg, cartLines);
        const response = await pg.goto(base + path, {
          waitUntil: "domcontentloaded",
        });
        const expect404 = ["404", "wholesale", "about"].includes(id);
        if (
          expect404
            ? response?.status() !== 404
            : (response?.status() ?? 500) >= 400
        )
          throw Error("HTTP " + response?.status() + " " + path);
        await pg.locator("html[data-shop-ready=true] main").waitFor();
        if (id === "articles") await pg.locator(".ed-card").first().waitFor();
        if (path.startsWith("/articles/"))
          await pg.locator(".ed-story-hero h1").waitFor();
        if (!state)
          await pg.locator("main h1").first().waitFor({ state: "attached" });
        if (path.startsWith("/product/"))
          await pg
            .locator(".gallery .photo-open[tabindex='0']")
            .first()
            .waitFor();
        if (path === "/cart" && id === "empty-cart")
          await pg.locator(".ck-empty").waitFor();
        if (path === "/cart" && id !== "empty-cart")
          await pg.locator(".ck-line").first().waitFor();
        if (path === "/cart" && id !== "empty-cart")
          await pg
            .locator(".ck-map-image")
            .first()
            .waitFor({ state: "attached" });
        if (["checkout", "promo", "cart-scroll"].includes(id)) {
          await pg.locator(".ck-pin,.ck-live-pin").first().waitFor();
          await pg.locator(".ck-map-image").first().evaluate(async (img) => {
            img.loading = "eager";
            await img.decode();
          });
        }
        await pg.evaluate(() => document.fonts.ready);
        await setup(pg, id);
        if (!state) {
          // A full-page screenshot does not scroll through the grid. Visit deferred
          // rows so the image shows the same controls and artwork a reader sees.
          const previews = pg.locator(
            '.product-card[data-scope="grid"]:has(> .card-picture > img)',
          );
          const pending = await previews.count();
          for (let i = 0; i < pending && (await previews.count()); i++) {
            const row = previews.first();
            const id = await row.getAttribute("data-card");
            await row.scrollIntoViewIfNeeded();
            await pg.waitForFunction(
              (id) =>
                !Array.from(
                  document.querySelectorAll('.product-card[data-scope="grid"]'),
                ).some(
                  (el) =>
                    el.getAttribute("data-card") === id &&
                    el.querySelector(":scope > .card-picture > img"),
                ),
              id,
            );
          }
          await pg.evaluate(async () => {
            for (const img of document.images) img.loading = "eager";
            await Promise.all(
              [...document.images].map((img) => img.decode().catch(() => {})),
            );
            window.scrollTo(0, 0);
          });
        } else await pg.waitForTimeout(150);
        const diagnostics = await pg.evaluate(
          (viewportWidth) => ({
            overflow: document.documentElement.scrollWidth > viewportWidth + 1,
            missing: [...document.images]
              .filter((i) => i.complete && i.currentSrc && !i.naturalWidth)
              .map((i) => i.getAttribute("src")),
            h1: document.querySelectorAll("h1").length,
          }),
          w,
        );
        await mkdir(dir + "/" + sub, { recursive: true });
        await sharp(
          await pg.screenshot({
            fullPage:
              !state ||
              [
                "pickup-invoice",
                "factory-card",
                "courier-sbp",
                "courier-cash",
                "invoice",
                "courier",
                "promo",
              ].includes(id),
            animations: "disabled",
            timeout: 20000,
          }),
        )
          .webp({ quality: 79, effort: 2 })
          .toFile(dir + "/" + file);
        all.push({
          id,
          label,
          path: path.startsWith("/order/success/")
            ? "/order/success/[id]"
            : path,
          w,
          h,
          file,
          state,
          diagnostics,
        });
        if (
          diagnostics.overflow ||
          diagnostics.missing.length ||
          errors.length ||
          (!state && diagnostics.h1 !== 1)
        )
          failed.push({ id, w, ...diagnostics, errors: errors.splice(0) });
      } catch (e) {
        failed.push({
          id,
          w,
          error: String(e).split("\n").slice(0, 3).join(" "),
        });
        errors.length = 0;
      }
    }
  } finally {
    await context.close();
  }
  console.log(w + " px: " + all.filter((x) => x.w === w).length + " снимков");
}
const browser = await chromium.launch();
try {
  await Promise.all(sizes.map(([w, h]) => capture(browser, w, h)));
} finally {
  await browser.close();
}
const prior = filter
  ? JSON.parse(await readFile(dir + "/manifest.json", "utf8").catch(() => "[]"))
  : [];
const records = [
  ...prior.filter((p) => !attempted.has(p.id + "@" + p.w)),
  ...all,
].sort((a, b) => a.id.localeCompare(b.id) || a.w - b.w);
await writeFile(dir + "/manifest.json", JSON.stringify(records, null, 2));
const oldChecks = filter
  ? JSON.parse(await readFile(dir + "/checks.json", "utf8").catch(() => "[]"))
  : [];
const checks = [
  ...oldChecks.filter((p) => !attempted.has(p.id + "@" + p.w)),
  ...failed,
];
await writeFile(dir + "/checks.json", JSON.stringify(checks, null, 2));
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const rows = [...new Set(records.map((x) => x.id))]
  .map((id) => {
    const shots = records.filter((x) => x.id === id);
    return (
      '<tr><th scope="row">' +
      escape(shots[0].label) +
      "</th>" +
      sizes
        .map(([w]) => {
          const f = shots.find((x) => x.w === w);
          return (
            "<td>" +
            (f ? '<a href="' + f.file + '">' + w + " px</a>" : "—") +
            "</td>"
          );
        })
        .join("") +
      "</tr>"
    );
  })
  .join("");
await writeFile(
  dir + "/index.html",
  '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Экраны ПолиАэрПак-Дон</title><style>body{font:16px system-ui;color:#23376c;margin:2rem}th,td{text-align:left;padding:.6rem;border-bottom:1px solid #dfe5e9}table{border-collapse:collapse}a{color:#006e9d}main{overflow:auto}</style><main><h1>Экраны ПолиАэрПак-Дон</h1><p>' +
    records.length +
    " снимков страниц и состояний.</p><table><thead><tr><th>Страница или состояние</th>" +
    sizes.map(([w]) => "<th>" + w + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows +
    "</tbody></table></main></html>",
);
console.log(records.length + " файлов; замечаний: " + checks.length);
if (checks.length) {
  console.log(JSON.stringify(checks).slice(0, 2500));
  process.exitCode = 1;
}
