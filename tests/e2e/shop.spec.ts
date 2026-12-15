import { isPageAvailable } from "../../src/lib/page-availability";
import { test, expect } from "@playwright/test";
test("каталог, фильтр, вариант, корзина и восстановление URL", async ({
  page,
}, info) => {
  await page.goto("/catalog");
  await expect(page.locator(".cat-grid .cat-tile")).toHaveCount(17);
  await page
    .locator('.cat-grid .cat-tile[href$="/catalog/paket-vpp"]')
    .filter({ visible: true })
    .first()
    .click();
  await expect(page).toHaveURL(/catalog\/paket-vpp/);
  await page.getByRole("button", { name: "Белый крафт", exact: true }).click();
  await expect(page).toHaveURL(/cover=kraft/);
  await expect(page.locator(".product-card").first()).toContainText(/крафт/i);
  await page.reload();
  await expect(page.locator(".product-card").first()).toContainText(/крафт/i);
  await page.locator(".product-card h3 a").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/крафт/i);
  const sizes = page
    .locator(".variants fieldset")
    .first()
    .getByRole("button", { pressed: false });
  await sizes.first().click();
  await expect(page).toHaveURL(/[?&]v=/);
  if (info.project.use.isMobile)
    await page.locator(".product-bottom button").first().click();
  else
    await page
      .locator(".detail-actions")
      .getByRole("button", { name: "Добавить в корзину" })
      .click();
  await page.goto("/cart");
  await expect(page.locator(".ck-line")).toHaveCount(1);
  await expect(page.locator(".ck-line")).toContainText(/крафт/i);
});
test("калькулятор конфигурирует тираж и заказную строку", async ({ page }) => {
  await page.goto("/calculator");
  await page.getByRole("spinbutton", { name: "Ширина, см" }).fill("30");
  await page.getByRole("spinbutton", { name: "Длина, см" }).fill("40");
  await page.getByRole("button", { name: "Добавить в корзину" }).click();
  await page.goto("/cart");
  await expect(page.locator(".ck-line")).toContainText("30×40");
  await expect(page.locator(".ck-line")).toContainText(/1\s?000/);
  await page.getByRole("button", { name: /Увеличить\sколичество/ }).click();
  await expect(page.locator(".ck-line")).toContainText(/1\s?100/);
});
test("поиск с клавиатуры, синонимы и пустая выдача", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("combobox", { name: "Поиск по магазину" });
  await input.click();
  await input.fill("пупырка");
  await expect(page.getByRole("option").first()).toBeVisible();
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(page).toHaveURL(/product/);
  await page.goto("/search?q=ыыыыыррр");
  await expect(
    page.getByRole("heading", { name: /ничего\sне\sнашлось/ }),
  ).toBeVisible();
});
test("кабинет, промокод и доступность временно закрытых разделов", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Личный кабинет", exact: true })
    .filter({ visible: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("PAK10");
  await page.getByRole("link", { name: "Перейти в каталог" }).click();
  await expect(page).toHaveURL(/\/catalog$/);
  for (const path of ["/wholesale", "/about"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(
      page.getByRole("heading", { name: "Такой страницы нет" }),
    ).toBeVisible();
  }
  const sitemap = await page.request.get("/sitemap.xml");
  expect(await sitemap.text()).not.toMatch(/\/(?:wholesale|about)<\/loc>/);
});
test("оптовая форма принимает заявку, когда раздел открыт", async ({
  page,
}) => {
  test.skip(!isPageAvailable("/wholesale"), "Оптовый каталог временно закрыт");
  await page.goto("/wholesale");
  await page.getByLabel("Имя", { exact: true }).fill("Демо");
  await page.locator("input[type=tel]").last().fill("79991234567");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Отправить заявку" }).click();
  await expect(
    page.getByRole("link", { name: /Скачать\sкаталог\sPDF/ }),
  ).toBeVisible();
});
test("ошибка 404 и переход на главную", async ({ page }) => {
  const r = await page.goto("/ne-suschestvuet");
  expect(r?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Такой страницы нет" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "На главную", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
});
test("фильтры открываются, сбрасываются, кнопка «Назад» возвращает запрос", async ({
  page,
}) => {
  await page.goto("/catalog/paket-vpp");
  await page.getByRole("button", { name: "Фильтры", exact: true }).click();
  await page.getByLabel("Цена до, ₽").fill("0.01");
  await page.getByRole("button", { name: /Показать\s[\d\s]+\sтовар/ }).click();
  await expect(
    page.getByRole("heading", { name: "Нет товаров с такими фильтрами" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Сбросить фильтры" }).click();
  await expect(page.locator(".product-card").first()).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "Нет товаров с такими фильтрами" }),
  ).toBeVisible();
});
