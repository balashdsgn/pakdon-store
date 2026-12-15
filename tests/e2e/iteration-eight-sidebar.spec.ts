import { test, expect } from "@playwright/test";
import { go } from "./iteration-helpers";

test("ПК — меню закреплено, прокручивается независимо и синхронизирует быстрые фильтры", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile);
  await page.setViewportSize({ width: 1440, height: 640 });
  await go(page, "/catalog/paket-vpp");
  const side = page.locator(".side .nav-card");
  const list = side.locator(".nav-filters:visible");
  const filter = list.getByRole("button", { name: /Белый крафт/ });
  await expect(list.getByRole("button")).toHaveCount(4);
  const oldNav = await side.elementHandle();
  const top = (await side.boundingBox())!.y;
  await page.evaluate(() => window.scrollBy(0, 3000));
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect((await side.boundingBox())!.y).toBeCloseTo(top, 0);
  const y = await page.evaluate(() => scrollY);
  await side.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect
    .poll(() => side.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(0);
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await filter.click();
  const chip = page
    .locator(".filters-row")
    .getByRole("button", { name: "Белый крафт" });
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await chip.click();
  await expect(filter).toHaveAttribute("aria-pressed", "false");
  await page.goBack();
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  const next = side.locator('a[href^="/catalog/"]').nth(1);
  await next.click();
  await expect(page).toHaveURL(
    new RegExp((await next.getAttribute("href"))! + "$"),
  );
  await expect(side.locator(".nav-item.active")).toHaveCount(1);
  expect(await oldNav!.evaluate((el) => el.isConnected)).toBe(true);
  await expect(list).toHaveCount(1);
});

test("Фильтр из открытого товара ведёт в категорию и не меняет параметры варианта", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile);
  await go(page, "/catalog/paket-vpp");
  await page.locator(".catalog-grid .product-card h3 a").first().click();
  await expect(page).toHaveURL(/\/product\//);
  await expect(
    page.locator('.product-sheet-panel[data-current="true"]'),
  ).toBeVisible();
  const item = page
    .locator(".side")
    .getByRole("button", { name: /Прозрачный/ });
  await item.click();
  await expect(page).toHaveURL(/\/catalog\/paket-vpp\?cover=transparent$/);
  await expect(
    page.locator(".filters-row").getByRole("button", { name: "Прозрачный" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".product-sheet-panel")).toHaveCount(0);
});
