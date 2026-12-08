import { expect, test, type Page } from "@playwright/test";

async function checkInputSizes(page: Page) {
  const inputs = page.locator(".form-field :is(input,textarea):visible");
  const count = await inputs.count();
  expect(count).toBeGreaterThan(0);
  for (const element of await inputs.all()) {
    await element.focus();
    expect(
      await element.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
    ).toBeGreaterThanOrEqual(16);
    await expect
      .poll(() => page.evaluate(() => window.visualViewport?.scale ?? 1))
      .toBe(1);
    await element.blur();
  }
}

test("мобильные поля сохраняют масштаб, телефон и выбор после закрытия шторки", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile);
  await page.goto("/calculator");
  await checkInputSizes(page);
  await page.getByRole("button", { name: /^Цвет\s/ }).click();
  const colors = page.getByRole("dialog", { name: "Цвет" });
  await colors.getByRole("button", { name: "Белый", exact: true }).click();
  await expect(page.getByRole("button", { name: "Цвет Белый" })).toBeVisible();
  await page
    .getByRole("button", { name: "Добавить в корзину", exact: true })
    .click();
  await page.goto("/cart");
  await expect(
    page.getByRole("heading", { name: "Состав заказа" }),
  ).toBeVisible();
  await checkInputSizes(page);
  const phone = page.getByRole("textbox", { name: "Телефон", exact: true });
  await expect(phone).toHaveValue("");
  await phone.focus();
  await expect(phone).toHaveValue("+7 (___) ___-__-__");
  await phone.pressSequentially("9991234567");
  await phone.blur();
  await expect(phone).toHaveValue("+7 (999) 123-45-67");
  await page.reload();
  await expect(phone).toHaveValue("+7 (999) 123-45-67");
  await page
    .getByRole("group", { name: "Способ получения" })
    .locator("label")
    .filter({ hasText: "Доставка" })
    .click();
  await checkInputSizes(page);
  await page
    .getByRole("group", { name: "Способы оплаты" })
    .locator("label")
    .filter({ hasText: "Счёт" })
    .click();
  await checkInputSizes(page);
});
