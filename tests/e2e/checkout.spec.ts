import { test, expect, type Page } from "./checkout-test";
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
async function cart(page: Page, initialLines: (typeof fixture)[] = [fixture]) {
  await page.addInitScript((lines) => {
    if (!sessionStorage.getItem("test-pad-checkout")) {
      localStorage.setItem(
        "pad-shop-cart-v1",
        JSON.stringify({ state: { lines }, version: 0 }),
      );
      sessionStorage.setItem("test-pad-checkout", "1");
    }
  }, initialLines);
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
  page.getByRole("checkbox", { name: /Я\sдаю/ }).check();
const submit = (page: Page) =>
  page.getByRole("button", { name: /Оформить\sзаказ/ }).click();

test("количество, удаление и отмена", async ({ page }) => {
  await cart(page);
  await page.getByRole("button", { name: /Увеличить\sколичество/ }).click();
  await expect(page.locator(".ck-line .stepper")).toContainText("2 уп.");
  await page.getByRole("button", { name: /Уменьшить\sколичество/ }).click();
  await page.getByRole("button", { name: /Уменьшить\sколичество/ }).click();
  await expect(
    page.getByRole("heading", { name: "В корзине пока пусто" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Отменить", exact: true }).click();
  await expect(page.locator(".ck-line .stepper")).toContainText("1 уп.");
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
  await expect(page.getByText(/Скидка\s10%\sприменена/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: /(?:Убрать|Удалить) промокод/ }),
  ).toHaveCount(0);
  await contacts(page);
  await submit(page);
  await expect(
    page.getByText("Нужно согласие на обработку данных"),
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
  const open = page.getByRole("button", { name: "Выбрать ПВЗ" });
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Выбрать ПВЗ" });
  const done = dialog.getByRole("button", { name: "Готово" });
  await expect(done).toBeDisabled();
  await dialog.getByRole("button", { name: /Служба\sдоставки/ }).click();
  await dialog.getByRole("radio", { name: "СДЭК", exact: true }).click();
  await expect(done).toBeDisabled();
  await dialog.getByRole("button", { name: /Адрес\sПВЗ/ }).click();
  await dialog.getByRole("searchbox").fill("нет такого адреса");
  await expect(dialog.getByText(/Пункты\sвыдачи\sне\sнайдены/)).toBeVisible();
  await dialog.getByRole("searchbox").fill("");
  await expect(dialog.getByRole("radio")).toHaveCount(2);
  await dialog.getByRole("searchbox").fill("сдэк Ленина");
  await expect(dialog.getByRole("radio")).toHaveCount(1);
  await dialog.getByRole("radio", { name: /Ленина, 43/ }).click();
  await expect(done).toBeEnabled();
  await done.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator("#ck-pointId")).toContainText(
    "СДЭК, г. Ростов-на-Дону, ул. Ленина, 43",
  );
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
    .getByRole("textbox", { name: "Адрес доставки" })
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
  await expect(
    page.getByText(/Демо-версия:\sзаказ\sне\sбудет\sпередан\sв\sработу/),
  ).toBeVisible();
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
      .filter({ hasText: /Не\sудалось\sоформить\sзаказ/ })
      .first(),
  ).toBeVisible();
  const retry = page.waitForRequest(
    (req) => req.url().endsWith("/api/orders") && req.method() === "POST",
  );
  await page.getByRole("button", { name: "Повторить", exact: true }).click();
  expect((await retry).postDataJSON().idempotencyKey).toBe(first);
  await expect(page).toHaveURL(/\/order\/success\//);
});

test("кнопка чата не перекрывает нижний бар и оформление", async ({
  page,
}, info) => {
  await cart(page);
  const mobile = info.project.use.isMobile;
  for (const width of mobile ? [375, 390] : [1200, 1440]) {
    await page.setViewportSize({ width, height: mobile ? 812 : 760 });
    for (const dy of [0, 250, 650, 1100]) {
      if (mobile) {
        await page.locator(".ck-sheet-scroll").evaluate(
          (el, y) => el.scrollTo({ top: y, behavior: "instant" }),
          dy,
        );
        await expect(page.locator(".floating-dock")).toHaveJSProperty("inert", true);
        await expect(page.locator(".ck-bottom-bar")).toBeInViewport({ ratio: 0.99 });
      } else {
        await page.evaluate(
          (y) => window.scrollTo({ top: y, behavior: "instant" }),
          dy,
        );
      }
      await page.evaluate(
        () =>
          new Promise<void>((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
      const button = await page
        .locator(".floating-dock .dock-chat")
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
  const factory = page.locator("#ck-factoryId");
  await expect(factory).toHaveAccessibleName(/Адрес\sзавода/);
  await factory.click();
  await page.locator(".form-option").filter({ hasText: "Краснодар" }).click();
  await expect(factory).toContainText("Краснодар");
  await expect(
    page.getByRole("region", { name: "Карта адресов" }).getByRole("button", { name: /Краснодар/ }),
  ).toBeVisible();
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
  await page.getByRole("button", { name: /Увеличить\sколичество/ }).click();
  await page.getByRole("button", { name: /Увеличить\sколичество/ }).click();
  await pick(page, "Способ получения", "Доставка");
  const address = page.getByRole("textbox", { name: "Адрес доставки" });
  await address.fill("Краснодар, ул. Красная, 100");
  await expect(
    page.getByText("Доставка бесплатная.", { exact: false }),
  ).toBeVisible();
  await address.fill("Москва, ул. Краснодарская, 1");
  await expect(
    page.getByText(
      /Стоимость\sдоставки\sпо\sвашему\sадресу\sуточнит\sменеджер/,
    ),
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
    .getByRole("textbox", { name: "Адрес доставки" })
    .fill("Москва, улица Садовая, 12");
  await expect(
    page.getByText("Доставка бесплатная.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Промокод", exact: true }).click();
  await page.getByRole("textbox", { name: "Введите промокод" }).fill("PAK10");
  await page.getByRole("button", { name: "Применить промокод" }).click();
  await expect(page.getByText(/Скидка\s10%\sприменена/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: /(?:Убрать|Удалить) промокод/ }),
  ).toHaveCount(0);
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
    page.getByText(/Пакет\sВПП\s30×40.*белый,\sбез\sклапана,\s35/),
  ).toBeVisible();
  await expect(
    page.getByText(
      /Пакет\sВПП\s30×40.*металлизированный,\sс\sклапаном\sи\sклеевым\sслоем,\s75/,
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

test("свайп строки, вертикальная прокрутка и отмена на прежнее место", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile);
  const items = [1, 2, 3].map((n) => ({
    ...fixture,
    id: "row-" + n,
    name: "Позиция " + n,
    packs: n,
  }));
  await cart(page, items);
  const row = page.locator('[data-line-id="row-2"]');
  async function drag(fraction: number, vertical = false) {
    const front = row.locator(".ck-line-front");
    await front.scrollIntoViewIfNeeded();
    const box = await front.boundingBox();
    if (!box) throw new Error("Строка не видна");
    const x = box.x + box.width * 0.85,
      y = box.y + box.height * 0.2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) {
      await page.mouse.move(
        x - ((vertical ? 2 : box.width * fraction) * i) / 8,
        y + ((vertical ? 70 : 1) * i) / 8,
      );
      await page.waitForTimeout(32);
    }
    await page.mouse.up();
  }
  await drag(0.25, true);
  await expect(row).toHaveAttribute("data-open", "false");
  await drag(0.25);
  await expect(row).toHaveAttribute("data-open", "true");
  await expect(
    row.getByRole("button", { name: "Удалить Позиция 2", exact: true }),
  ).toBeVisible();
  await page.getByRole("heading", { name: "Состав заказа" }).click();
  await expect(row).toHaveAttribute("data-open", "false");
  await drag(0.6);
  await expect(row).toHaveCount(0);
  await page.getByRole("button", { name: "Отменить", exact: true }).click();
  await expect(page.locator(".ck-line-body p")).toHaveText(
    items.map((i) => i.name),
  );
  await expect(row.locator(".stepper")).toContainText("2 уп.");
  await page.reload();
  await expect(page.locator(".ck-line-body p")).toHaveText(
    items.map((i) => i.name),
  );
});

test("ошибки ведут к полю, проверка ИНН сохраняет правки в черновике", async ({
  page,
}) => {
  await cart(page);
  await submit(page);
  const errors = page
    .getByRole("status")
    .filter({ hasText: "Заполните 4 поля" });
  await expect(errors).toBeVisible();
  const name = page.getByRole("textbox", { name: "ФИО", exact: true });
  await expect(name).toBeInViewport();
  await expect(name).not.toBeFocused();
  await errors.getByRole("button", { name: "Показать" }).click();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(name).toBeInViewport();
  await expect(name).not.toBeFocused();
  await name.fill("Демо покупатель");
  await expect(name).not.toHaveAttribute("aria-invalid", "true");
  await page
    .getByRole("textbox", { name: "Почта", exact: true })
    .fill("demo@example.org");
  await expect(
    page.getByText(/После\sоформления\sоткроется\sзащищённая/),
  ).toBeVisible();
  await page.getByRole("checkbox", { name: "Оплата при получении" }).check();
  await expect(
    page.getByText("Оплатите картой при получении заказа."),
  ).toBeVisible();
  await pick(page, "Способы оплаты", "СБП");
  await expect(
    page.getByText(/После\sоформления\sпокажем\sQR-код/),
  ).toBeVisible();
  await pick(page, "Способы оплаты", "Счёт");
  const inn = page.getByRole("textbox", { name: "ИНН", exact: true });
  await inn.fill("6122017155");
  await expect(
    page.getByText("Проверьте ИНН — не сходится контрольное число"),
  ).toBeVisible();
  await inn.fill("6122017154");
  await expect(page.getByText("Найдено", { exact: true })).toBeVisible();
  const legal = page.getByRole("textbox", { name: "Юридический адрес" });
  await expect(legal).toHaveValue(/Ленинаван/);
  await legal.fill("Ростов-на-Дону, ул. Садовая, 7");
  await page.reload();
  await expect(page.getByText("Найдено", { exact: true })).toBeVisible();
  await expect(legal).toHaveValue("Ростов-на-Дону, ул. Садовая, 7");
  await inn.fill("7704217370");
  await expect(
    page.getByRole("textbox", { name: "Название организации или ИП" }),
  ).toHaveValue(/^ООО\s«/);
  await expect(legal).not.toHaveValue("Ростов-на-Дону, ул. Садовая, 7");
});

test("панель оформления освобождает место для экранной клавиатуры", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile);
  await cart(page);
  const field = page.getByRole("textbox", { name: "ФИО", exact: true });
  await field.focus();
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, "height", {
      value: window.innerHeight * 0.55,
      configurable: true,
    });
    viewport.dispatchEvent(new Event("resize"));
  });
  await expect(page.locator(".ck-fixed-submit")).toBeHidden();
  await field.blur();
  await expect(page.locator(".ck-fixed-submit")).toBeVisible();
});
