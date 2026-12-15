import { test, expect } from "@playwright/test";
test("покупки из двух вкладок сохраняются вместе", async ({
  page,
  context,
}) => {
  const second = await context.newPage();
  await Promise.all([
    page.goto("/product/paket-vpp"),
    second.goto("/product/kurerskiy-paket"),
  ]);
  const add = (p: typeof page) =>
    p
      .locator(".detail-actions button,.product-bottom button")
      .filter({ hasText: /в\sкорзину/i, visible: true })
      .first()
      .click();
  await Promise.all([add(page), add(second)]);
  await expect
    .poll(async () =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("pad-shop-cart-v1") ?? "{}").state
            ?.lines.length,
      ),
    )
    .toBe(2);
  await page.goto("/cart");
  await expect(page.locator(".ck-line")).toHaveCount(2);
  await second.close();
});
test("Escape возвращает фокус на кнопку личного кабинета", async ({ page }) => {
  await page.goto("/");
  const open = page
    .getByRole("button", { name: "Личный кабинет", exact: true })
    .filter({ visible: true });
  await open.focus();
  await open.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(open).toBeFocused();
});
test("возврат со страницы товара восстанавливает поисковый запрос", async ({
  page,
}, info) => {
  await page.goto("/search?q=скотч");
  await page.locator(".product-card h3 a").first().click();
  await expect(
    page.locator(".product-panel").getByRole("heading", { level: 1 }),
  ).toBeVisible();
  if (info.project.use.isMobile)
    await page.getByRole("button", { name: "Закрыть карточку товара" }).click();
  else await page.goBack();
  await expect(page).toHaveURL(/\/search\?q=/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("скотч");
});
