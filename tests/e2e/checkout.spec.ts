import { test, expect, type Page } from "@playwright/test";
import products from "../../src/data/mock/products.json";
import type { Product } from "../../src/lib/api/types";
import {
  bagPrice,
  defaultConfig,
  type CalculatorConfig,
} from "../../src/lib/pricing/calculator";

const bag = (products as Product[]).find((p) => p.categoryId === "paket-vpp")!;
const variant = bag.variants.find((v) => v.available)!;
const fixture = {
  id: variant.id,
  productId: bag.id,
  variantId: variant.id,
  article: variant.article,
  name: variant.name,
  image: (variant.images[0] ?? bag.images[0])!.src,
  pricePerUnit: variant.pricePerUnit,
  packQty: variant.packQty,
  packs: 1,
  unit: bag.unit,
  externalId1C: null,
  variantExternalId1C: null,
  priceTiers: bag.priceTiers,
};
async function cart(page: Page) {
  await page.addInitScript((line) => {
    if (!sessionStorage.getItem("test-pad-checkout")) {
      localStorage.setItem(
        "pad-shop-cart-v1",
        JSON.stringify({ state: { lines: [line] }, version: 0 }),
      );
      sessionStorage.setItem("test-pad-checkout", "1");
    }
  }, fixture);
  await page.goto("/cart");
  await expect(
    page.getByRole("heading", { name: "Состав заказа" }),
  ).toBeVisible();
}
async function contacts(page: Page) {
  await page
    .getByRole("textbox", { name: "ФИО", exact: true })
    .fill("Покупатель Демо");
  const phone = page.getByRole("textbox", { name: "Телефон", exact: true });
  await phone.click();
  await phone.pressSequentially("9991234567");
  await page
    .getByRole("textbox", { name: "Почта", exact: true })
    .fill("demo@example.org");
}
async function pick(page: Page, group: string, option: string) {
  await page
    .getByRole("group", { name: group, exact: true })
    .locator("label")
    .filter({ hasText: option })
    .click();
}
const agree = (page: Page) =>
  page.getByRole("checkbox", { name: /Я даю/ }).check();
const submit = (page: Page) =>
  page.getByRole("button", { name: /Оформить заказ/ }).click();

test("количество, удаление и отмена", async ({ page }, info) => {
  await cart(page);
  await page.getByRole("button", { name: /Увеличить количество/ }).click();
  await expect(page.locator(".ck-step")).toContainText("2 уп.");
  if (info.project.name === "mobile") {
    const front = page.locator(".ck-line-front");
    const bounds = await front.boundingBox();
    if (!bounds) throw new Error("Строка корзины скрыта");
    const cdp = await page.context().newCDPSession(page);
    const y = bounds.y + bounds.height / 2,
      x = bounds.x + bounds.width - 15;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x - 100, y }],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await cdp.detach();
    await page
      .getByRole("button", { name: "Удалить " + fixture.name, exact: true })
      .click();
  } else {
    await page.locator(".ck-line").first().hover();
    await page.getByRole("button", { name: /Удалить позицию/ }).click();
  }
  await expect(
    page.getByRole("heading", { name: "В корзине пока пусто" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Отменить", exact: true }).click();
  await expect(page.locator(".ck-step")).toContainText("2 уп.");
});

test("промокод, согласие и самовывоз с наличными", async ({ page }) => {
  await cart(page);
  await expect(
    page.getByRole("textbox", { name: "ИНН", exact: true }),
  ).toHaveCount(0);
  await pick(page, "Способы оплаты", "Наличными");
  await page.getByRole("button", { name: "Промокод", exact: true }).click();
  const code = page.getByRole("textbox", { name: "Введите промокод" });
  await code.fill("EXPIRED");
  await page.getByRole("button", { name: "Применить промокод" }).click();
  await expect(page.getByText("Промокод не найден или истёк")).toBeVisible();
  await code.fill("PAK10");
  await page.getByRole("button", { name: "Применить промокод" }).click();
  await expect(page.getByText(/Скидка 10% применена/)).toBeVisible();
  await contacts(page);
  await submit(page);
  await expect(
    page.getByText("Для оформления заказа нужно ваше согласие"),
  ).toBeVisible();
  await agree(page);
  await submit(page);
  await expect(page).toHaveURL(/\/order\/success\//);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /ПАД-\d{4}-\d{6}/,
  );
  await page.reload();
  await expect(page.getByText(fixture.name)).toBeVisible();
});

test("ПВЗ и СБП", async ({ page }) => {
  let orders = 0;
  page.on("request", (req) => {
    if (req.url().endsWith("/api/orders") && req.method() === "POST") orders++;
  });
  await cart(page);
  await pick(page, "Способы оплаты", "Наличными");
  await pick(page, "Способ получения", "ПВЗ");
  await expect(
    page.getByRole("radio", { name: "По карте", exact: true }),
  ).toBeChecked();
  await expect(page.getByRole("radio", { name: "Наличными" })).toHaveCount(0);
  await page.getByRole("button", { name: /Служба доставки/ }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "СДЭК", exact: true })
    .click();
  await page
    .getByRole("button", { name: /Адрес пункта выдачи заказов/ })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("searchbox").fill("нет такого адреса");
  await expect(dialog.getByText(/Пункты выдачи не найдены/)).toBeVisible();
  await dialog.getByRole("searchbox").fill("");
  await dialog.locator(".ck-location").first().click();
  await expect(dialog).toHaveCount(0);
  await pick(page, "Способы оплаты", "СБП");
  await contacts(page);
  await agree(page);
  await submit(page);
  await expect(
    page.getByRole("heading", { name: "Оплата через СБП" }),
  ).toBeVisible();
  const pendingId = await page.evaluate(
    () =>
      JSON.parse(sessionStorage.getItem("pad:pending-payment") ?? "null")?.id,
  );
  expect(pendingId).toBeTruthy();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Оплата через СБП" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Перейти к заказу" }).click();
  await expect(page).toHaveURL(new RegExp("/order/success/" + pendingId + "$"));
  await expect
    .poll(() =>
      page.evaluate(() => sessionStorage.getItem("pad:pending-payment")),
    )
    .toBeNull();
  await page.goto("/cart");
  await expect(
    page.getByRole("heading", { name: "В корзине пока пусто" }),
  ).toBeVisible();
  expect(orders).toBe(1);
});

test("доставка и счёт с автозаполнением", async ({ page }) => {
  await cart(page);
  await pick(page, "Способ получения", "Доставка");
  await page
    .getByRole("combobox", { name: "Адрес доставки" })
    .fill("Ростов-на-Дону, ул. Большая Садовая, 46");
  await pick(page, "Способы оплаты", "Счёт");
  await page
    .getByRole("textbox", { name: "ИНН", exact: true })
    .fill("6122017154");
  await expect(
    page.getByRole("textbox", { name: "Название организации или ИП" }),
  ).toHaveValue("ООО «ПолиАэрПак-Дон»");
  await expect(page.getByRole("textbox", { name: "КПП" })).toHaveValue(
    "612201001",
  );
  await contacts(page);
  await agree(page);
  await submit(page);
  await expect(page).toHaveURL(/\/order\/success\//);
  await expect(page.getByText(/Счёт отправим на почту/)).toBeVisible();
});

test("сбой отправки сохраняет форму и ключ заказа", async ({ page }) => {
  await cart(page);
  await pick(page, "Способы оплаты", "Наличными");
  await contacts(page);
  await agree(page);
  let first = "";
  await page.route(
    "**/api/orders",
    async (route) => {
      first = (route.request().postDataJSON() as { idempotencyKey: string })
        .idempotencyKey;
      await route.abort("failed");
    },
    { times: 1 },
  );
  await submit(page);
  await expect(
    page.getByRole("textbox", { name: "ФИО", exact: true }),
  ).toHaveValue("Покупатель Демо");
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: /Не удалось оформить заказ/ })
      .first(),
  ).toBeVisible();
  const retry = page.waitForRequest(
    (req) => req.url().endsWith("/api/orders") && req.method() === "POST",
  );
  await submit(page);
  expect((await retry).postDataJSON().idempotencyKey).toBe(first);
  await expect(page).toHaveURL(/\/order\/success\//);
});

test("кнопка чата не перекрывает нижний бар и оформление", async ({
  page,
}, info) => {
  await cart(page);
  const mobile = info.project.name === "mobile";
  for (const width of mobile ? [375, 390] : [1200, 1440]) {
    await page.setViewportSize({ width, height: mobile ? 812 : 760 });
    for (const dy of [0, 250, 650, 1100]) {
      await page.evaluate(
        (y) => window.scrollTo({ top: y, behavior: "instant" }),
        dy,
      );
      await page.evaluate(
        () =>
          new Promise<void>((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
      const button = await page
        .getByRole("button", { name: "Чат с консультантом" })
        .boundingBox();
      const target = await (
        mobile
          ? page.locator(".ck-bottom-bar")
          : page.locator(".ck-order-action button")
      ).boundingBox();
      expect(button).not.toBeNull();
      expect(target).not.toBeNull();
      if (!button || !target)
        throw new Error("Не найдена кнопка чата или оформления");
      expect(
        button.x < target.x + target.width &&
          button.x + button.width > target.x &&
          button.y < target.y + target.height &&
          button.y + button.height > target.y,
      ).toBe(false);
      if (mobile) {
        expect(button.y + button.height).toBeLessThanOrEqual(target.y);
        const physical = await page.evaluate(() => ({
          width: visualViewport?.width ?? innerWidth,
          height: visualViewport?.height ?? innerHeight,
          documentWidth: document.documentElement.scrollWidth,
        }));
        expect(physical.documentWidth).toBeLessThanOrEqual(width + 1);
        expect(target.y + target.height).toBeLessThanOrEqual(
          physical.height + 1,
        );
        expect(button.x + button.width).toBeLessThanOrEqual(physical.width + 1);
      }
    }
  }
});

test("выбор второго завода, возврат к карте и КПП для ИП", async ({ page }) => {
  let orders = 0;
  page.on("request", (req) => {
    if (req.url().endsWith("/api/orders") && req.method() === "POST") orders++;
  });
  await cart(page);
  await page
    .getByRole("button", { name: /Адрес завода/ })
    .first()
    .click();
  await page
    .getByRole("dialog")
    .locator(".ck-location")
    .filter({ hasText: "Краснодар" })
    .click();
  await expect(
    page.getByRole("button", { name: /Адрес завода/ }).first(),
  ).toContainText("Краснодар");
  await pick(page, "Способы оплаты", "Счёт");
  await page
    .getByRole("textbox", { name: "ИНН", exact: true })
    .fill("6122017154");
  await expect(page.getByRole("textbox", { name: "КПП" })).toHaveValue(
    "612201001",
  );
  await page
    .getByRole("textbox", { name: "ИНН", exact: true })
    .fill("500100732259");
  await expect(page.getByRole("textbox", { name: "КПП" })).toHaveCount(0);
  await expect(
    page.getByRole("textbox", { name: "Название организации или ИП" }),
  ).toHaveValue("ИП Иванов И. И.");
  await pick(page, "Способы оплаты", "По карте");
  await expect(
    page.getByRole("textbox", { name: "ИНН", exact: true }),
  ).toHaveCount(0);
  await contacts(page);
  await agree(page);
  await submit(page);
  await expect(
    page.getByRole("heading", { name: "Переход к оплате…" }),
  ).toBeVisible();
  const pendingId = await page.evaluate(
    () =>
      JSON.parse(sessionStorage.getItem("pad:pending-payment") ?? "null")?.id,
  );
  expect(pendingId).toBeTruthy();
  await page.reload();
  await expect(page).toHaveURL(new RegExp("/order/success/" + pendingId + "$"));
  expect(orders).toBe(1);
});

test("новая корзина очищает старый промежуточный экран оплаты", async ({
  page,
}) => {
  await page.addInitScript(() =>
    sessionStorage.setItem(
      "pad:pending-payment",
      JSON.stringify({
        id: "63a907d5-74ec-44a7-878d-a62829448573",
        method: "sbp",
      }),
    ),
  );
  await cart(page);
  await expect(
    page.getByRole("heading", { name: "Состав заказа" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => sessionStorage.getItem("pad:pending-payment")),
  ).toBeNull();
});

test("стоимость доставки меняется вместе с городом в форме и BFF", async ({
  page,
}) => {
  await cart(page);
  await page.getByRole("button", { name: /Увеличить количество/ }).click();
  await page.getByRole("button", { name: /Увеличить количество/ }).click();
  await pick(page, "Способ получения", "Доставка");
  const address = page.getByRole("combobox", { name: "Адрес доставки" });
  await address.fill("Краснодар, ул. Красная, 100");
  await expect(
    page.getByText("Доставка бесплатная.", { exact: false }),
  ).toBeVisible();
  await address.fill("Москва, ул. Краснодарская, 1");
  await expect(
    page.getByText(/Стоимость доставки по вашему адресу уточнит менеджер/),
  ).toBeVisible();
  await pick(page, "Способы оплаты", "Наличными");
  await contacts(page);
  await agree(page);
  const sent = page.waitForRequest(
    (req) => req.url().endsWith("/api/orders") && req.method() === "POST",
  );
  await submit(page);
  expect((await sent).postDataJSON().clientTotals.delivery).toBeNull();
  await expect(page).toHaveURL(/\/order\/success\//);
});

test("смешанный заказ сохраняет промокоды и характеристики в квитанции", async ({
  page,
  request,
}) => {
  const configs: CalculatorConfig[] = [
    {
      ...defaultConfig,
      width: 30,
      length: 40,
      color: "white",
      valve: "none",
      density: 35,
      quantity: 500,
      promoCode: "PAK10",
    },
    {
      ...defaultConfig,
      width: 30,
      length: 40,
      color: "metallic",
      valve: "adhesive",
      density: 75,
      quantity: 500,
      promoCode: "FREESHIP",
    },
  ];
  const custom = configs.map((cfg, i) => ({
    ...fixture,
    id: "custom-" + i,
    productId: "custom",
    variantId: "custom-" + i,
    article: "PAD-CUSTOM",
    name: "Пакет под размер",
    pricePerUnit: bagPrice(cfg),
    packQty: 1,
    packs: cfg.quantity,
    priceTiers: [],
    custom: cfg,
  }));
  const lines = [fixture, ...custom];
  await page.addInitScript((seed) => {
    if (!sessionStorage.getItem("test-pad-checkout")) {
      localStorage.setItem(
        "pad-shop-cart-v1",
        JSON.stringify({ state: { lines: seed }, version: 0 }),
      );
      sessionStorage.setItem("test-pad-checkout", "1");
    }
  }, lines);
  await page.goto("/cart");
  await expect(
    page.getByRole("heading", { name: "Состав заказа" }),
  ).toBeVisible();
  await pick(page, "Способ получения", "Доставка");
  await page
    .getByRole("combobox", { name: "Адрес доставки" })
    .fill("Москва, улица Садовая, 12");
  await expect(
    page.getByText("Доставка бесплатная.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Промокод", exact: true }).click();
  await page.getByRole("textbox", { name: "Введите промокод" }).fill("PAK10");
  await page.getByRole("button", { name: "Применить промокод" }).click();
  await expect(page.getByText(/Скидка 10% применена/)).toBeVisible();
  await pick(page, "Способы оплаты", "Наличными");
  await contacts(page);
  await agree(page);
  const sent = page.waitForRequest(
    (req) => req.url().endsWith("/api/orders") && req.method() === "POST",
  );
  await submit(page);
  const dto = (await sent).postDataJSON();
  const ordinaryCents =
    Math.round(fixture.pricePerUnit * 100) * fixture.packQty;
  const eligibleCents =
    ordinaryCents +
    Math.round(custom[1]!.pricePerUnit * 100) * custom[1]!.packs;
  const subtotalCents =
    eligibleCents +
    Math.round(custom[0]!.pricePerUnit * 100) * custom[0]!.packs;
  const discountCents = Math.round(eligibleCents * 0.1);
  expect(dto.clientTotals).toEqual({
    subtotal: subtotalCents / 100,
    discount: discountCents / 100,
    delivery: 0,
    total: (subtotalCents - discountCents) / 100,
  });
  await expect(page).toHaveURL(/\/order\/success\//);
  await expect(
    page.getByText(/Пакет ВПП 30×40.*белый, без клапана, 35/),
  ).toBeVisible();
  await expect(
    page.getByText(
      /Пакет ВПП 30×40.*металлизированный, с клапаном и клеевым слоем, 75/,
    ),
  ).toBeVisible();
  const id = page.url().split("/").at(-1)!;
  const authoritative = await (
    await request.get("/api/orders?id=" + id)
  ).json();
  const saved = await page.evaluate(
    (orderId) =>
      JSON.parse(sessionStorage.getItem("pad:receipt-" + orderId) ?? "null"),
    id,
  );
  expect(authoritative.lines).toEqual(saved.lines);
});
