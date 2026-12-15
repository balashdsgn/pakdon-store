import { test, expect, type Page } from "./checkout-test";
import { fillCart, go, selectMethod } from "./iteration-helpers";
import { swipeDown } from "./swipe-down";

const listing = "/catalog/paket-vpp";
const checkout = (page: Page) =>
  page.getByRole("dialog", { name: "Оформление заказа", exact: true });
const close = (page: Page) =>
  checkout(page).getByRole("button", { name: "Закрыть оформление заказа" });

async function openFromListing(page: Page) {
  await go(page, listing);
  await page
    .locator(".product-grid .product-card")
    .first()
    .getByRole("button", { name: "В корзину", exact: true })
    .tap();
  const opener = page.locator(".floating-dock .dock-cart");
  await expect(opener).toBeVisible();
  await page.evaluate(() =>
    window.scrollTo({ top: 1250, behavior: "instant" }),
  );
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(0);
  await opener.tap();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(checkout(page).locator(".ck-line")).toHaveCount(1);
  await expect(page.locator(".shop-page-content")).toHaveJSProperty(
    "inert",
    true,
  );
  return { opener, y };
}

test("оформление из каталога сохраняет позицию, ФИО, способ доставки, оплату и промокод после свайпа и закрытия", async ({
  page,
  isMobile,
  browserName,
}) => {
  test.skip(!isMobile);
  await page.setViewportSize({ width: 390, height: 844 });
  const { opener, y } = await openFromListing(page);
  const name = checkout(page).getByRole("textbox", {
    name: "ФИО",
    exact: true,
  });
  await name.fill("Тестовый покупатель");
  await selectMethod(page, "Способ получения", "Доставка");
  await selectMethod(page, "Способы оплаты", "Наличными");
  await checkout(page)
    .getByRole("button", { name: "Промокод", exact: true })
    .tap();
  const promo = checkout(page).getByRole("textbox", {
    name: "Введите промокод",
  });
  await promo.fill("pak2");
  const scroller = checkout(page).locator(".ck-sheet-scroll");
  expect(await scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await swipeDown(
    page,
    checkout(page).locator(".ck-sheet-heading"),
    browserName === "chromium",
  );
  async function checkReturn() {
    await expect(page).toHaveURL(new RegExp(listing + "$"));
    await expect(checkout(page)).toHaveCount(0);
    await expect(page.locator(".shop-page-content")).toHaveJSProperty(
      "inert",
      false,
    );
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
  }
  await checkReturn();
  await opener.tap();
  await expect(name).toHaveValue("Тестовый покупатель");
  await expect(
    checkout(page).getByRole("radio", { name: "Доставка" }),
  ).toBeChecked();
  const cash = checkout(page).getByRole("radio", { name: "Наличными" });
  await expect(cash).toBeChecked();
  await expect(promo).toHaveValue("PAK2");
  await checkout(page)
    .getByRole("button", { name: "Применить промокод" })
    .tap();
  await expect(checkout(page).locator(".ck-offer")).toContainText("PAK2");
  await close(page).tap();
  await checkReturn();
  await opener.tap();
  await expect(name).toHaveValue("Тестовый покупатель");
  await expect(checkout(page).locator(".ck-offer")).toContainText("PAK2");
  await swipeDown(
    page,
    checkout(page).getByRole("heading", { name: "Состав заказа" }),
    browserName === "chromium",
  );
  await checkReturn();
});

test("прямой вход открывает шторку над главной, при отключении анимации крестик сразу возвращает на главную", async ({
  page,
  isMobile,
  browserName,
}) => {
  test.skip(!isMobile);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await go(page, "/cart");
  await expect(checkout(page)).toBeVisible();
  await expect(
    checkout(page).getByRole("heading", { name: "В корзине пока пусто" }),
  ).toBeVisible();
  await expect(page.locator(".ck-home[inert]")).toBeAttached();
  await swipeDown(
    page,
    checkout(page).locator(".ck-sheet-heading"),
    browserName === "chromium",
    24,
  );
  await expect(page.locator(".ck-home[inert] .home-stack")).toBeAttached();
  await expect(checkout(page).locator(".footer")).toHaveCount(0);
  expect(
    await page.locator(".ck-stage").evaluate((el) => el.getAnimations().length),
  ).toBe(0);
  await close(page).tap();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(".home-stack")).toBeVisible();
  await expect(checkout(page)).toHaveCount(0);
});

test("фото и название открывают нужный вариант поверх оформления и возвращают обратно в форму", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile);
  const { y } = await openFromListing(page);
  const name = checkout(page).getByRole("textbox", {
    name: "ФИО",
    exact: true,
  });
  await name.fill("Покупатель Демо");
  await name.blur();
  for (const selector of [".ck-photo", ".ck-name"]) {
    const row = checkout(page).locator(".ck-line");
    const id = await row.getAttribute("data-line-id");
    const target = row.locator(selector);
    await expect(target).toHaveAttribute("href", new RegExp("v=" + id + "$"));
    await target.tap();
    await expect(page).toHaveURL(/\/product\//);
    const product = page.locator('.product-sheet-panel[data-current="true"]');
    await expect(product).toBeVisible();
    await expect(page.locator(".shop-page-base[inert] .ck-sheet")).toHaveCount(
      1,
    );
    await product
      .getByRole("button", { name: "Закрыть карточку товара" })
      .tap();
    await expect(page).toHaveURL(/\/cart$/);
    await expect(name).toHaveValue("Покупатель Демо");
    await expect(checkout(page).locator(".ck-fixed-submit")).toBeInViewport();
    await expect
      .poll(() =>
        page.evaluate(() =>
          parseFloat(document.body.style.getPropertyValue("--bottom-bar-h")),
        ),
      )
      .toBeGreaterThan(0);
  }
  await close(page).tap();
  await expect(page).toHaveURL(new RegExp(listing + "$"));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
});

test("на ПК из шапки открывается страница оформления, возврат из товара сохраняет данные", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile);
  await go(page, listing);
  await page
    .locator(".product-grid .product-card")
    .first()
    .getByRole("button", { name: "В корзину", exact: true })
    .click();
  await page.locator(".head-cart").click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.locator(".shop-page-content")).toBeHidden();
  await expect(checkout(page)).toHaveCount(0);
  const form = page.locator("#ck-order");
  await expect(form.locator(".ck-summary")).toBeVisible();
  const name = form.getByRole("textbox", { name: "ФИО", exact: true });
  await name.fill("Тестовый покупатель");
  await form.locator(".ck-name").click();
  await expect(page).toHaveURL(/\/product\//);
  await expect(
    page.locator('.product-sheet-panel[data-current="true"]'),
  ).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(name).toHaveValue("Тестовый покупатель");
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(listing + "$"));
  await expect(page.locator(".product-grid")).toBeVisible();
});

test("компактный состав и карточки способов в один ряд, длинный список на ПК прокручивается независимо", async ({
  page,
  isMobile,
}) => {
  await page.setViewportSize({ width: isMobile ? 390 : 1440, height: 844 });
  await fillCart(page, isMobile ? 1 : 8);
  const summary = page.locator(".ck-summary");
  const row = summary.locator(".ck-line").first();
  const photo = row.locator(".ck-photo");
  await expect(photo.locator("img")).toBeVisible();
  // The storefront scales rem units with viewport width. At the Figma widths
  // a CSS pixel can still be rounded to a fraction by the layout engine.
  for (const [locator, property, expected] of [
    [photo, "width", isMobile ? 57 : 80],
    [row.locator(".ck-name"), "font-size", isMobile ? 14 : 16],
    [row.locator(".stepper"), "height", isMobile ? 36 : 40],
    [row.locator(".shop-price strong"), "font-size", isMobile ? 16 : 24],
  ] as const) {
    const actual = await locator.evaluate(
      (el, prop) => parseFloat(getComputedStyle(el).getPropertyValue(prop)),
      property,
    );
    expect(actual, property).toBeCloseTo(expected, 1);
  }
  for (const group of ["delivery", "payment"]) {
    const track = page.locator(".ck-choices-" + group);
    await expect(track.locator("label")).toHaveCount(
      group === "delivery" ? 3 : 4,
    );
    expect(await track.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(
      isMobile,
    );
    const rows = await track
      .locator("label")
      .evaluateAll(
        (els) => new Set(els.map((el) => el.getBoundingClientRect().top)).size,
      );
    expect(rows).toBe(1);
  }
  if (isMobile) return;
  await expect(summary).toHaveCSS("position", "sticky");
  const list = summary.locator(".ck-lines");
  const total = summary.locator(".ck-total");
  const start = await total.boundingBox();
  await list.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect(await total.boundingBox()).toEqual(start);
  await expect(
    summary.getByRole("button", { name: "Оформить заказ" }),
  ).toBeInViewport();
});

test("ПК — возврат к оформлению из того же товара после перехода через корзину в шапке", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile);
  await go(page, listing);
  const card = page.locator(".product-grid .product-card").first();
  await card.getByRole("button", { name: "В корзину", exact: true }).click();
  await card.locator("h3 a").click();
  const product = page.locator('.product-sheet-panel[data-current="true"]');
  await expect(product).toBeVisible();
  await page.locator(".head-cart").click();
  await expect(page).toHaveURL(/\/cart$/);
  const name = page
    .locator("#ck-order")
    .getByRole("textbox", { name: "ФИО", exact: true });
  await name.fill("Тестовый покупатель");
  await page.locator(".ck-summary .ck-name").first().click();
  await expect(product).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(product).toHaveCount(0);
  await expect(name).toBeVisible();
  await expect(name).toHaveValue("Тестовый покупатель");
  await name.click();
  await expect(name).toBeFocused();
});
