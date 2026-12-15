import { expect, test } from "@playwright/test";
import { go } from "./iteration-helpers";
import { swipeDown } from "./swipe-down";

test.skip(({ isMobile }) => !isMobile, "Мобильная шторка товара");

test("фото, описание и закреплённая цена слева от кнопки и счётчика", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await go(page, "/catalog/paket-vpp");
  await page.locator(".catalog-grid .product-card h3 a").first().click();
  const sheet = page.locator('.product-sheet-panel[data-current="true"]');
  await expect(sheet).toBeInViewport({ ratio: 0.999 });
  await expect(page.locator(".site-head")).toBeHidden();
  await expect(page.locator(".product-sheet-dimmer")).toHaveCSS(
    "opacity",
    "0.45",
  );
  await expect(sheet.locator(".thumbs")).toBeHidden();
  await expect(sheet.locator(".product-gallery-dots")).toBeVisible();
  const photo = sheet.locator(".main-photo");
  await expect(photo.getByRole("button", { name: "Поделиться" })).toBeVisible();
  await expect(photo.getByRole("heading")).toHaveCount(0);
  const heading = sheet.locator(".product-heading");
  await expect(heading.locator("p")).toContainText(/шт\.\s*\/\s*уп\./);
  await expect(heading.locator("h1")).toHaveCSS("font-weight", "700");
  const photoBox = (await photo.boundingBox())!;
  expect(photoBox.width).toBeGreaterThan(360);
  expect((await heading.boundingBox())!.y).toBeGreaterThan(
    photoBox.y + photoBox.height,
  );
  const summary = sheet.locator(".product-description");
  const details = summary.locator("p");
  const lines = () =>
    details.evaluate(
      (el) =>
        el.getBoundingClientRect().height /
        parseFloat(getComputedStyle(el).lineHeight),
    );
  expect(await lines()).toBeCloseTo(2, 1);
  await summary.getByRole("button", { name: "Развернуть" }).click();
  expect(await lines()).toBeGreaterThan(2);
  await summary.getByRole("button", { name: "Свернуть" }).click();
  expect(await lines()).toBeCloseTo(2, 1);

  const bar = sheet.locator(".product-bottom");
  const add = bar.getByRole("button", { name: "В корзину", exact: true });
  const price = bar.locator(".bar-price");
  const pack = sheet.locator(".pack-price");
  await expect(pack).toContainText("за упаковку");
  await expect(sheet.locator(".detail-price")).toBeHidden();
  const readAmount = (text: string) =>
    Number(text.replace(/[^\d,]/g, "").replace(",", "."));
  const packQty = parseInt(
    (await heading.locator("p").innerText()).replace(/\s/g, ""),
    10,
  );
  const unitPrice = readAmount(await price.locator("strong").innerText());
  expect(readAmount(await pack.locator("strong").innerText())).toBeCloseTo(
    unitPrice * packQty,
    2,
  );
  await expect(price.locator(".price-unit")).toHaveText("/ шт.");
  const priceBox = (await price.boundingBox())!;
  const buttonBox = (await add.boundingBox())!;
  expect(priceBox.x + priceBox.width).toBeLessThan(buttonBox.x);
  expect(buttonBox.y + buttonBox.height).toBeGreaterThan(820);
  await add.click();
  const plus = bar.getByRole("button", { name: "Увеличить количество" });
  await plus.click();
  await expect(bar.locator(".step-count")).toContainText(/2\s*уп\./);
  for (let count = 3; count <= 5; count++) await plus.click();
  await expect(bar.locator(".step-count")).toContainText(/5\s*уп\./);
  await expect
    .poll(async () => readAmount(await price.locator("strong").innerText()))
    .toBeLessThan(unitPrice);
  const discountedPrice = readAmount(await price.locator("strong").innerText());
  await expect
    .poll(async () => readAmount(await pack.locator("strong").innerText()))
    .toBeCloseTo(discountedPrice * packQty, 2);
  await sheet.locator(".product-sheet-scroll").evaluate((el) => {
    el.scrollTop = 500;
  });
  await expect
    .poll(async () => (await bar.locator(".stepper").boundingBox())!.x)
    .toBeCloseTo(buttonBox.x, 0);
  expect((await price.boundingBox())!.y).toBeCloseTo(priceBox.y, 0);
  await sheet.getByRole("button", { name: "Закрыть карточку товара" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator(".site-head")).toBeVisible();
  await expect(page).toHaveURL(/\/catalog\/paket-vpp/);
});

test("свайп вниз по фото возвращает в список, короткий свайп оставляет товар", async ({
  page,
  browserName,
}) => {
  await go(page, "/catalog/paket-vpp");
  const item = page.locator(".catalog-grid .product-card h3 a").nth(5);
  await item.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await item.click();
  const sheet = page.locator('.product-sheet-panel[data-current="true"]');
  const photo = sheet.locator(".main-photo");
  await expect(sheet).toBeInViewport({ ratio: 0.999 });
  await swipeDown(page, photo, browserName === "chromium", 25);
  await expect(sheet).toBeInViewport({ ratio: 0.999 });
  await expect(page.locator("dialog.lightbox")).toHaveCount(0);
  await swipeDown(page, photo, browserName === "chromium");
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL(/\/catalog\/paket-vpp/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(before, 0);
  await expect(item).toBeInViewport();
});

test("прямая ссылка показывает зачёркнутую цену и закрывается в категорию", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await go(page, "/product/paket-vpp?v=pad-vpp-10x10-n");
  await page.setViewportSize({ width: 320, height: 670 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(320);
  const bar = page.locator(".product-bottom");
  await expect(bar.locator(".bar-price strong")).toHaveText("1,85 ₽");
  await expect(bar.locator(".bar-price del")).toHaveText("2,31 ₽");
  await page.getByRole("button", { name: "Закрыть карточку товара" }).click();
  await expect(page).toHaveURL(/\/catalog\/paket-vpp/);
});
