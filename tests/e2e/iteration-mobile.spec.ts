import { expect, test, type Locator } from "@playwright/test";
import { drag, fillCart, go, hold, selectMethod } from "./iteration-helpers";

test.skip(({ isMobile }) => !isMobile, "Мобильная приёмка");

test("корзина и выключенный чат стоят в одном ряду, уведомление появляется над ними", async ({
  page,
}) => {
  await go(page, "/catalog/paket-vpp");
  const dock = page.locator(".floating-dock"),
    chat = dock.getByRole("button", { name: /чат/i });
  await expect(chat).toHaveAttribute("aria-disabled", "true");
  const cards = page.locator(".product-grid .product-card");
  await cards
    .first()
    .getByRole("button", { name: "В корзину", exact: true })
    .tap();
  // No toast: the cart button itself shows «+1» for a moment.
  await expect(dock.locator(".dock-gain")).toHaveText("+1");
  const cart = dock.getByRole("link", { name: /корзин/i });
  await expect(cart).toBeVisible();
  await expect
    .poll(async () => {
      const [basket, c] = await Promise.all([
        cart.boundingBox(),
        chat.boundingBox(),
      ]);
      return (
        !!basket &&
        !!c &&
        basket.x + basket.width <= c.x + 1 &&
        Math.abs(basket.y - c.y) <= 2 &&
        Math.abs(basket.height - c.height) <= 2
      );
    })
    .toBe(true);
  await expect(
    page.getByText("Товар добавлен в корзину", { exact: true }),
  ).toHaveCount(0);
  await cards
    .nth(1)
    .getByRole("button", { name: "В корзину", exact: true })
    .tap();
  await expect(dock.locator(".dock-gain")).toHaveText("+1");
});

test("шапка сворачивает верхнюю строку при прокрутке и остаётся раскрытой при открытом меню", async ({
  page,
}) => {
  await go(page, "/");
  const phone = page.locator("header .phone-trigger").first();
  const headerSearch = page.locator("header [role=search]").first();
  const bottom = (locator: Locator) =>
    locator.evaluate((el) => el.getBoundingClientRect().bottom);
  await page.evaluate(() => scrollBy(0, 400));
  await expect.poll(() => bottom(phone)).toBeLessThanOrEqual(1);
  await expect(headerSearch).toBeInViewport();
  await page.evaluate(() => scrollBy(0, -6));
  await expect
    .poll(() => phone.evaluate((el) => el.getBoundingClientRect().top))
    .toBeGreaterThan(0);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(300);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(phone).toBeInViewport();
  await page.getByRole("button", { name: /Открыть\sменю/ }).click();
  const menu = page.getByRole("dialog");
  await expect(menu).toBeVisible();
  await page.evaluate(() => window.scrollBy(0, 400));
  await expect(
    page.getByRole("button", { name: "Закрыть меню" }),
  ).toBeInViewport();
});

test("меню выдерживает пять последовательных открытий и закрытий", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await go(page, "/");
  const toggle = page.getByRole("button", { name: /Открыть\sменю/ }).first();
  for (let i = 0; i < 5; i++) {
    await toggle.tap();
    const close = page.getByRole("button", { name: "Закрыть меню" });
    await close.tap();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await expect(toggle).toBeInViewport();
  await toggle.tap();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("телефоны открываются снизу, шеврон разворачивается", async ({ page }) => {
  await go(page, "/");
  const trigger = page.locator("header .phone-trigger").first();
  const arrow = trigger.locator("svg,[class*=chevron]").last();
  const rotation = () =>
    arrow.evaluate((el) => {
      const style = getComputedStyle(el);
      const m = new DOMMatrixReadOnly(
        style.transform === "none" ? undefined : style.transform,
      );
      return (
        Math.round((Math.atan2(m.b, m.a) * 180) / Math.PI) +
        (parseInt(style.rotate) || 0)
      );
    });
  const before = await rotation();
  await trigger.tap();
  const dialog = page.getByRole("dialog", { name: /Связаться\sс\sзаводом/ });
  await expect(dialog.getByRole("link", { name: /Позвонить/ })).toHaveCount(2);
  await expect
    .poll(() => rotation().then((v) => Math.abs(v - before) % 360))
    .toBe(180);
  await expect
    .poll(async () => {
      const b = await dialog.boundingBox();
      return Math.abs(b!.y + b!.height - page.viewportSize()!.height);
    })
    .toBeLessThanOrEqual(4);
});

test("поиск удерживает кнопку всех результатов над уменьшенной видимой областью", async ({
  page,
}) => {
  await go(page, "/");
  const input = page
    .getByLabel("Поиск по магазину", { exact: true })
    .filter({ visible: true });
  await input.first().tap();
  const cancel = page.getByRole("button", { name: "Отмена", exact: true });
  await expect(cancel).toBeVisible();
  await page.locator("input:focus").fill("пакет");
  const action = page
    .getByRole("button", { name: /Показать\sвсе\sрезультаты/ })
    .or(page.getByRole("link", { name: /Показать\sвсе\sрезультаты/ }))
    .first();
  await expect(action).toBeVisible();
  await page.setViewportSize({
    width: page.viewportSize()!.width,
    height: 400,
  });
  await expect
    .poll(() =>
      action.evaluate((el) => {
        const v = visualViewport!;
        const b = el.getBoundingClientRect();
        return (
          b.top >= v.offsetTop - 1 && b.bottom <= v.offsetTop + v.height + 1
        );
      }),
    )
    .toBe(true);
  await action.tap();
  await expect(page).toHaveURL(/\/search\?q=/);
  await expect(cancel).toHaveCount(0);
});

test("фокус полей корзины и калькулятора не увеличивает масштаб iPhone", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "webkit", "Масштаб iOS проверяется в WebKit");
  await fillCart(page, 1);
  for (const path of ["/cart", "/calculator"]) {
    if (path === "/calculator") await go(page, path);
    else await selectMethod(page, "Способы оплаты", "Счёт");
    const inputs = page
      .locator(
        "main input:not([type=hidden]):not([type=radio]):not([type=checkbox]),main textarea,main select",
      )
      .filter({ visible: true });
    expect(await inputs.count()).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < (await inputs.count()); i++) {
      const input = inputs.nth(i);
      if (!(await input.isEditable())) continue;
      await input.tap();
      await expect
        .poll(() => page.evaluate(() => visualViewport!.scale))
        .toBe(1);
      expect(
        await input.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
      ).toBeGreaterThanOrEqual(16);
      await input.blur();
    }
  }
});

test("свайп фото листает галерею одной карточки, свайп по названию листает ленту", async ({
  page,
  browserName,
}) => {
  await go(page, "/");
  const card = page.locator(".product-card").first();
  const photo = card.locator("[data-gallery],.card-picture").first();
  const imageIndex = () =>
    card
      .locator(".photo-dots")
      .evaluate((d) =>
        [...d.children].findIndex((x) =>
          x.matches(
            ".on,.active,[aria-current=true],[aria-pressed=true],[data-active=true]",
          ),
        ),
      );
  const left = () => card.evaluate((e) => e.getBoundingClientRect().left);
  await photo.scrollIntoViewIfNeeded();
  const x = await left(),
    i = await imageIndex();
  expect(i).toBeGreaterThanOrEqual(0);
  await drag(page, photo, 0.65, browserName === "chromium");
  await expect.poll(imageIndex).not.toBe(i);
  expect(Math.abs((await left()) - x)).toBeLessThan(3);
  await drag(
    page,
    card.locator("h3").first(),
    0.74,
    browserName === "chromium",
  );
  await expect.poll(left).toBeLessThan(x - 22);
});

test("степпер различает обычное нажатие и удержание и останавливается на единице", async ({
  page,
}) => {
  await fillCart(page, 1);
  const row = page.locator(".ck-line").first(),
    plus = row.getByRole("button", { name: /Увеличить\sколичество/ }),
    minus = row.getByRole("button", { name: /Уменьшить\sколичество/ });
  const count = () =>
    page.evaluate(() =>
      Number(
        JSON.parse(localStorage.getItem("pad-shop-cart-v1")!).state.lines[0]
          ?.packs,
      ),
    );
  await plus.tap();
  await expect.poll(count).toBe(2);
  await hold(page, plus, 1500);
  await expect.poll(count).toBeGreaterThan(7);
  await hold(page, minus, 3400);
  await expect.poll(count).toBe(1);
  await expect(row).toBeVisible();
});

test("свайп 60% удаляет среднюю позицию, отмена возвращает её на прежнее место", async ({
  page,
  browserName,
}) => {
  await fillCart(page, 3);
  const names = () =>
    page.locator(".ck-line .ck-line-body p").allTextContents();
  const prior = await names();
  expect(new Set(prior).size).toBe(3);
  await drag(
    page,
    page.locator(".ck-line-front").nth(1),
    0.66,
    browserName === "chromium",
  );
  await expect(page.locator(".ck-line")).toHaveCount(2);
  await page.getByRole("button", { name: "Отменить", exact: true }).tap();
  await expect.poll(names).toEqual(prior);
});

test("оформление показывает пояснения, заполняет ИНН и прокручивает к ошибке без фокуса", async ({
  page,
}) => {
  await fillCart(page, 1);
  await selectMethod(page, "Способы оплаты", "Счёт");
  await page
    .getByRole("textbox", { name: "ИНН", exact: true })
    .fill("6122017154");
  await expect(
    page.getByRole("textbox", { name: /Название\sорганизации/ }),
  ).toHaveValue(/ПолиАэрПак/i);
  await expect(
    page.getByRole("textbox", { name: "КПП", exact: true }),
  ).toHaveValue("612201001");
  await selectMethod(page, "Способы оплаты", "По карте");
  await expect(
    page.getByText(/защищённая\sстраница\sоплаты\sбанка/i),
  ).toBeVisible();
  await selectMethod(page, "Способы оплаты", "СБП");
  await expect(page.getByText(/QR.код/i)).toBeVisible();
  const submit = page
    .getByRole("button", { name: /Оформить\sзаказ/ })
    .filter({ visible: true })
    .last();
  const firstError = page.getByRole("textbox", { name: "ФИО", exact: true });
  await page.setViewportSize({ width: 390, height: 568 });
  await page.locator(".ck-sheet-scroll").evaluate((el) =>
    el.scrollTo({ top: el.scrollHeight, behavior: "instant" }),
  );
  await expect(firstError).not.toBeInViewport();
  await submit.click();
  await expect(page.getByText(/Заполните\s+\d+\s+пол/)).toBeVisible();
  await expect(firstError).toHaveAttribute("aria-invalid", "true");
  await expect(
    page.locator(".form-field[data-error=true]").filter({ has: firstError }),
  ).toBeVisible();
  await expect(firstError).toBeInViewport();
  await expect(firstError).not.toBeFocused();
  await page.getByRole("button", { name: "Показать", exact: true }).click();
  await expect(firstError).toBeInViewport();
  await expect(firstError).not.toBeFocused();
});

test("поиск из меню открывает одну панель и принимает ввод", async ({
  page,
}) => {
  await go(page, "/");
  await page.getByRole("button", { name: "Открыть меню" }).tap();
  const menu = page.getByRole("dialog", { name: "Меню" });
  await page.locator(".site-head input").tap();
  const search = page.getByRole("dialog", { name: "Поиск по магазину" });
  await expect(search).toBeVisible();
  await expect(menu).toHaveCount(0);
  const input = search.getByRole("combobox");
  await expect(input).toBeFocused();
  await input.fill("пакет");
  await expect(search.getByRole("option").first()).toBeVisible();
  await search.getByRole("button", { name: "Отмена" }).tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
