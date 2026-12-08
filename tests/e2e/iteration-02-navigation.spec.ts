import { expect, test, type Locator, type Page } from "@playwright/test";
import { fillCart, go, selectMethod } from "./iteration-helpers";

async function bounds(locator: Locator) {
  await expect(locator).toBeVisible();
  return locator.evaluate((element) => {
    const { left, top, right, bottom, height } =
      element.getBoundingClientRect();
    return { left, top, right, bottom, height };
  });
}

// Chromium exposes native device gestures. Mobile WebKit exposes native tap only; there the
// test exercises the scroll container and reports the native swipe separately.
async function scrollResults(page: Page, list: Locator, chromium: boolean) {
  const box = await bounds(list);
  const x = (box.left + box.right) / 2;
  const start = box.top + box.height * 0.72;
  if (!chromium) {
    test
      .info()
      .annotations.push({
        type: "input",
        description:
          "WebKit mobile: programmatic scroll. A native iOS swipe requires a device.",
      });
    await list.evaluate((area) =>
      area.scrollBy({ top: 430, behavior: "instant" }),
    );
    return;
  }
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y: start }],
    });
    for (let i = 1; i <= 10; i++) {
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x, y: start - i * box.height * 0.049 }],
      });
      await page.waitForTimeout(17);
    }
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } finally {
    await session.detach();
  }
}

test.describe("мобильная навигация итерации 02", () => {
  test.skip(({ isMobile }) => !isMobile, "Мобильный профиль");

  for (const [width, height] of [
    [375, 667],
    [390, 844],
  ] as const) {
    test(`меню открывается под живой шапкой и помещается на ${width}×${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await go(page, "/");
      const header = page.locator("header.site-head");
      const toggle = header.getByRole("button", { name: "Открыть меню" });
      await toggle.click();
      const menu = page.getByRole("dialog", { name: "Меню" });
      const bottom = (await bounds(header)).bottom;
      const panel = await bounds(menu);
      expect(Math.abs(panel.top - bottom)).toBeLessThanOrEqual(1);
      expect(panel.bottom).toBeLessThanOrEqual(height + 1);
      expect(await menu.evaluate((el) => el.scrollHeight)).toBeLessThanOrEqual(
        height - bottom + 1,
      );
      const nav = menu.getByRole("navigation").first();
      const last = nav.getByRole("link").last();
      expect((await bounds(last)).bottom).toBeLessThanOrEqual(height + 1);
      const clipped = await menu.evaluate((el) =>
        [el, ...el.querySelectorAll<HTMLElement>("*")]
          .filter(
            (child) =>
              /(auto|scroll)/.test(getComputedStyle(child).overflowY) &&
              child.scrollHeight > child.clientHeight + 1,
          )
          .map((child) => child.className),
      );
      expect(clipped).toEqual([]);
      await expect(
        menu.getByRole("link", { name: "О компании", exact: true }),
      ).toBeVisible();
      await expect(menu.getByRole("link", { name: /\+7/ })).toHaveCount(2);
      await expect(menu.getByRole("combobox")).toHaveCount(0);
      await expect(
        header.getByRole("button", { name: "Закрыть меню" }),
      ).toBeVisible();
      await header.getByRole("button", { name: "Закрыть меню" }).click();
      await expect(menu).toBeHidden();
      await expect(toggle).toBeFocused();
    });
  }

  test("первые 30 пикселей прокрутки сдвигают шапку на 30, затем она доводится", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await go(page, "/");
    await page.evaluate(() => document.fonts.ready);
    const header = page.locator("header.site-head");
    const start = (await bounds(header)).top;
    const sampled = await header.evaluate(async (el) => {
      window.scrollTo({ top: 30, behavior: "instant" });
      await new Promise<void>((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => done())),
      );
      return { top: el.getBoundingClientRect().top, scrollY: window.scrollY };
    });
    expect(sampled.scrollY).toBeCloseTo(30, 0);
    expect(Math.abs(start - sampled.top - 30)).toBeLessThanOrEqual(2);
    await expect
      .poll(async () => (await bounds(header)).top, { timeout: 1800 })
      .toBeLessThan(sampled.top - 2);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect
      .poll(async () => (await bounds(header)).top)
      .toBeCloseTo(start, 0);
  });

  test("двадцать живых подсказок прокручиваются внутри поиска", async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await go(page, "/");
    const initialY = await page.evaluate(() => window.scrollY);
    await page
      .getByLabel("Поиск по магазину", { exact: true })
      .filter({ visible: true })
      .first()
      .click();
    const response = page.waitForResponse((res) => {
      const url = new URL(res.url());
      return (
        url.pathname === "/api/search" && url.searchParams.get("q") === "пакет"
      );
    });
    await page.locator("input:focus").fill("пакет");
    const result = await response;
    expect(result.ok()).toBe(true);
    expect((await result.json()).items.length).toBeGreaterThanOrEqual(20);
    const list = page.getByRole("listbox").filter({ visible: true });
    const options = list.getByRole("option");
    await expect.poll(() => options.count()).toBeGreaterThanOrEqual(20);
    const first = options.first();
    const before = (await bounds(first)).top;
    await scrollResults(
      page,
      page.locator(".search-screen-body"),
      browserName === "chromium",
    );
    await expect
      .poll(async () => (await bounds(first)).top, { timeout: 4000 })
      .toBeLessThan(before - 60);
    expect(await page.evaluate(() => window.scrollY)).toBe(initialY);
  });
});

test.describe("настольная навигация итерации 02", () => {
  test.skip(({ isMobile }) => !!isMobile, "Настольный профиль");

  for (const [width, height] of [
    [1366, 768],
    [1440, 900],
  ] as const) {
    test(`видны все разделы и оба телефона в сайдбаре ${width}×${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await go(page, "/");
      const side = page.getByRole("complementary", {
        name: "Разделы каталога",
      });
      const nav = side.getByRole("navigation");
      expect((await bounds(nav)).bottom).toBeLessThanOrEqual(height + 1);
      await expect(
        nav.getByRole("link", { name: "О компании", exact: true }),
      ).toBeVisible();
      const phones = side.getByRole("link", { name: /\+7/ });
      await expect(phones).toHaveCount(2);
      expect((await bounds(phones.last())).bottom).toBeLessThanOrEqual(
        height + 1,
      );
    });
  }
});

test("основные кнопки, теги и цена калькулятора используют заданные стили", async ({
  page,
}) => {
  await go(page, "/catalog/paket-vpp");
  const buttons = page.locator(".btn:visible");
  expect(await buttons.count()).toBeGreaterThan(0);
  const gradients = await buttons.evaluateAll((list) =>
    list
      .filter((button) =>
        [null, "::before", "::after"].some((pseudo) => {
          const style = getComputedStyle(button, pseudo);
          return (
            (!pseudo || !["none", "normal"].includes(style.content)) &&
            style.backgroundImage.includes("gradient(")
          );
        }),
      )
      .map((button) => button.textContent?.trim()),
  );
  expect(gradients).toEqual([]);
  const tags = page.locator(".product-card .badge:visible");
  expect(await tags.count()).toBeGreaterThan(0);
  await expect.soft(tags.locator("svg, img, [role=img]")).toHaveCount(0);
  await go(page, "/calculator");
  const price = page.locator(".calc-price");
  await expect(price).toBeVisible();
  const shadows = await price.evaluate((el) =>
    [el, ...el.querySelectorAll("*")].map(
      (child) => getComputedStyle(child).textShadow,
    ),
  );
  expect(shadows.every((shadow) => shadow === "none")).toBe(true);
});

test("поле адреса доставки открывает доступные подсказки приложения", async ({
  page,
}) => {
  await fillCart(page, 1);
  await selectMethod(page, "Способ получения", "Доставка");
  const address = page.getByRole("combobox", { name: /Адрес доставки/ });
  await expect(address).toBeVisible();
  await expect(page.locator("datalist, input[list]")).toHaveCount(0);
  await address.fill("Ростов");
  await expect(address).toHaveAttribute("aria-expanded", "true");
  await address.press("ArrowDown");
  await address.press("Enter");
  await expect(address).not.toHaveValue("Ростов");
});
