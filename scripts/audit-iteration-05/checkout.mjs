import { chromium } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

const [origin, phase] = process.argv.slice(2);
if (
  new URL(origin).hostname !== "127.0.0.1" ||
  !["before", "after"].includes(phase)
)
  throw Error("Use a local review server and before/after");
const out = path.resolve("docs/review/iteration-05", phase);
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
  for (const width of process.env.REVIEW_WIDTH
    ? [Number(process.env.REVIEW_WIDTH)]
    : [390, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 390 ? 844 : 900 },
      reducedMotion: "reduce",
    });
    try {
      const page = await context.newPage();
      await page.route("**/api/leads", (route) =>
        route.fulfill({ status: 201, json: { ok: true } }),
      );
      page.setDefaultTimeout(15000);
      const goto = async (route) => {
        await page.goto(origin + route);
        await page
          .locator("html[data-shop-ready=true]")
          .waitFor({ state: "attached" });
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
      };
      const snap = async (id, element) => {
        if (element) await element.scrollIntoViewIfNeeded();
        await page.screenshot({
          path: path.join(out, id + "-" + width + ".jpg"),
          quality: 84,
        });
        console.log(phase, width, id);
      };
      const method = async (text) =>
        page
          .getByRole("group", { name: "Способ получения", exact: true })
          .locator("label")
          .filter({ hasText: text })
          .click();
      const close = async () => {
        await page
          .getByRole("dialog")
          .getByRole("button", { name: "Закрыть", exact: true })
          .click();
        await page.getByRole("dialog").waitFor({ state: "detached" });
      };
      await goto("/cart");
      await page
        .getByRole("heading", { name: "В корзине пока пусто" })
        .waitFor();
      await snap("H1");
      await page.evaluate(
        (lines) =>
          localStorage.setItem(
            "pad-shop-cart-v1",
            JSON.stringify({ state: { lines }, version: 0 }),
          ),
        lines,
      );
      await goto("/cart");
      await page.locator(".ck-line").first().waitFor();
      await snap("H2", page.locator(".ck-line").first());
      await snap("H3", page.locator(".ck-summary h2"));
      if (width === 1440 && phase === "after") {
        const summary = page.locator(".ck-summary");
        const controls = summary.locator(
          "h2, .ck-total, .ck-order-action button",
        );
        const positions = () =>
          controls.evaluateAll((elements) =>
            elements.map((el) => {
              const box = el.getBoundingClientRect();
              return {
                top: box.top,
                bottom: box.bottom,
                visible: box.top >= 0 && box.bottom <= innerHeight,
              };
            }),
          );
        const start = await positions();
        const offset = await summary.locator(".ck-lines").evaluate((list) => {
          list.scrollTo({ top: list.scrollHeight, behavior: "instant" });
          return list.scrollTop;
        });
        const end = await positions();
        if (
          offset <= 0 ||
          !end.every(
            (box, i) => box.visible && Math.abs(box.top - start[i].top) < 1,
          )
        )
          throw Error(
            "Состав заказа не прокручивается независимо от итогов и кнопки",
          );
        await snap("H3-list-end");
        console.log(
          "H3: список прокручен на",
          offset,
          "px, заголовок, итог и кнопка неподвижны",
        );
      }
      await page.getByRole("button", { name: "Промокод", exact: true }).click();
      await page
        .getByRole("textbox", { name: "Введите промокод" })
        .fill("PAK10");
      await page.getByRole("button", { name: "Применить промокод" }).click();
      await page.locator(".ck-offer").waitFor();
      await snap("H4", page.locator(".ck-offer"));
      await page
        .getByRole("button", { name: /^Адрес\sзавода/ })
        .first()
        .click();
      await page.getByRole("dialog").waitFor();
      await snap("H6");
      await close();
      await snap("H6-map", page.locator(".ck-map").first());
      await method("ПВЗ");
      await page.locator(".ck-pin.badge-cdek").first().waitFor();
      await snap("H5-map", page.locator(".ck-map").first());
      await page.getByRole("button", { name: /Адрес\sпункта\sвыдачи/ }).click();
      await page.getByRole("dialog").waitFor();
      await snap("H5");
      await page.getByRole("searchbox").fill("Несуществующий адрес");
      await snap("H5-empty");
      await close();
      await method("Доставка");
      const address = page.getByLabel("Адрес доставки", { exact: true });
      await address.fill("Краснодар");
      await snap("H7", address);
      await snap("H8", page.locator(".ck-fields .form-check").first());
      await page.getByRole("button", { name: /Оформить\sзаказ/ }).click();
      await page.locator("[aria-invalid=true]").first().waitFor();
      await page.waitForTimeout(500);
      await snap("H9");
      const id = "6776b213-b849-4ab1-aa15-cc9f7fe10638";
      await page.evaluate(
        (id) =>
          sessionStorage.setItem(
            "pad:receipt-" + id,
            JSON.stringify({
              id,
              number: "ПАД-2026-000001",
              payment: "cash",
              total: 4990,
              lines: [{ name: "Пакет ВПП", units: 1000, amount: 4990 }],
            }),
          ),
        id,
      );
      await goto("/order/success/" + id);
      await page
        .getByText("ПАД-2026-000001", { exact: false })
        .first()
        .waitFor();
      await snap(
        "H10",
        page.getByRole("link", { name: "Вернуться в каталог" }),
      );
      if (phase === "after") {
        await context.grantPermissions(["clipboard-read", "clipboard-write"], {
          origin,
        });
        await page.getByRole("button", { name: "Скопировать ссылку" }).click();
        const copied = page.getByRole("button", {
          name: "Скопировано",
          exact: true,
        });
        await copied.waitFor();
        if (
          (await page.evaluate(() => navigator.clipboard.readText())) !==
          page.url()
        )
          throw Error("Ссылка в буфере отличается от адреса подтверждения");
        await snap("H10-copied", copied);
      }
      await goto("/wholesale");
      await page
        .locator(".ed-wholesale-hero")
        .getByText("Скачать каталог")
        .click();
      const form =
        phase === "before"
          ? page.locator("#catalog-request form")
          : page.getByRole("dialog").locator("form");
      await form.waitFor();
      await snap("F2", form.getByLabel("Имя", { exact: true }));
      await form.getByLabel("Имя", { exact: true }).fill("Иван");
      const phone = form.locator("input[type=tel]");
      await phone.click();
      await phone.pressSequentially("9991234567");
      await form.getByRole("checkbox").check();
      await form.getByRole("button", { name: "Отправить заявку" }).click();
      const pdf = page.getByRole("link", { name: /Скачать\sкаталог\sPDF/ });
      await pdf.waitFor();
      await snap("F3", pdf);
      await goto("/wholesale");
      await page
        .locator(".ed-wholesale-hero")
        .getByText("Скачать каталог")
        .click();
      if (phase === "after")
        await page
          .getByRole("heading", { name: /Вы\sуже\sотправили/ })
          .waitFor();
      await snap("F3-repeat");
      await goto("/");
      await page.locator(".promo-finance").first().getByRole("button").click();
      const lead = page.getByRole("dialog");
      await lead.getByLabel("Имя", { exact: true }).fill("Иван");
      await lead.getByLabel("Комментарий, если нужен").click();
      await snap("C3", lead.getByLabel("Имя", { exact: true }));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
