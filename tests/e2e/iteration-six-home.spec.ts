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

test("пункты меню проявляются сверху вниз во время раскрытия панели", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Бургер виден на мобильном экране");
  await go(page, "/");
  const stages = await page.locator(".site-head").evaluate(async (head) => {
    const button = head.querySelector<HTMLButtonElement>(".burger-button")!;
    button.click();
    await new Promise(requestAnimationFrame);
    const motions = head
      .getAnimations()
      .filter((motion) => motion instanceof CSSTransition);
    const rows = [
      ...head.querySelectorAll(
        "#mobile-menu .nav-title, #mobile-menu .nav-item, #mobile-menu hr, #mobile-menu .nav-phones",
      ),
    ];
    return [100, 300].map((time) => {
      motions.forEach((motion) => {
        motion.pause();
        motion.currentTime = time;
      });
      return {
        reveal: Number(
          getComputedStyle(head).getPropertyValue("--menu-reveal"),
        ),
        opacity: rows.map((row) => Number(getComputedStyle(row).opacity)),
      };
    });
  });
  for (const { reveal, opacity } of stages) {
    expect(reveal).toBeGreaterThan(0);
    expect(reveal).toBeLessThan(1);
    expect(opacity.length).toBeGreaterThan(2);
    expect(opacity).toEqual([...opacity].sort((a, b) => b - a));
  }
  const [early, middle] = stages;
  expect(early!.opacity[0]).toBeGreaterThan(0);
  expect(early!.opacity[0]).toBeLessThan(1);
  expect(early!.opacity.at(-1)).toBe(0);
  expect(middle!.opacity[1]).toBeGreaterThan(early!.opacity[1]!);
});

test("клавиатура переводит фокус в мобильное меню и возвращает на кнопку", async ({
  page,
  isMobile,
  browserName,
}) => {
  test.skip(!isMobile, "Бургер виден на мобильном экране");
  await go(page, "/");
  const burger = page.locator(".burger-button");
  await burger.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("dialog", { name: "Меню" });
  await expect(menu.locator(".nav-title")).toBeFocused();
  // Safari uses Option+Tab to include links in keyboard navigation by default.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(menu.locator(".nav-item[href]").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(burger).toBeFocused();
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
