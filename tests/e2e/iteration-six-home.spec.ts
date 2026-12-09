import { expect, test } from "@playwright/test";
import { go } from "./iteration-helpers";

test("промокод есть в карусели, в ленте остаются два баннера", async ({
  page,
}) => {
  await go(page, "/");
  await expect(page.locator(".hero-carousel .promo-promo")).toHaveCount(1);
  const inline = page.locator(".home-stack > .promo-banner");
  await expect(inline).toHaveCount(2);
  await expect(inline.nth(0)).toHaveClass(/promo-delivery/);
  await expect(inline.nth(1)).toHaveClass(/promo-finance/);
});

test("временно закрытые разделы видны в меню и не принимают ввод", async ({
  page,
  isMobile,
}) => {
  await go(page, "/");
  if (isMobile)
    await page.getByRole("button", { name: "Открыть меню" }).click();
  const menu = isMobile
    ? page.getByRole("dialog", { name: "Меню" })
    : page.locator(".side");
  for (const name of ["Оптовый каталог", "О компании"]) {
    const item = menu.getByRole("link", { name, exact: true });
    await expect(item).toBeVisible();
    await expect(item).toBeDisabled();
    expect(await item.getAttribute("href")).toBeNull();
    expect(await item.evaluate((el) => (el as HTMLElement).tabIndex)).toBe(-1);
    expect(await item.evaluate((el) => getComputedStyle(el).filter)).toMatch(
      /opacity\(0\.45\)/,
    );
    const box = await item.boundingBox();
    if (!box) throw new Error(name);
    if (isMobile)
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page).toHaveURL(/\/$/);
    await expect(
      menu.getByRole("link", { name: "Полезные статьи" }),
    ).toHaveAttribute("href", "/articles");
  }
  await expect(
    page.locator("footer a[href='/about'], footer a[href='/wholesale']"),
  ).toHaveCount(0);
});

test("ссылки заводов сохраняют оформление при наведении, почта подчёркивается", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Наведение указателя проверяется на ПК");
  await go(page, "/");
  const footer = page.locator("footer");
  const rating = footer.locator(".rating").first();
  const mail = footer.getByRole("link", { name: "s@pakdon.ru" });
  const color = await rating.evaluate((el) => getComputedStyle(el).color);
  await rating.hover();
  await expect(rating).toHaveCSS("color", color);
  await expect(rating).toHaveCSS("cursor", "pointer");
  await expect(rating).toHaveCSS("text-decoration-line", "none");
  await mail.hover();
  await expect
    .poll(() =>
      mail.evaluate((el) => getComputedStyle(el, "::after").transform),
    )
    .toBe("matrix(1, 0, 0, 1, 0, 0)");
});
