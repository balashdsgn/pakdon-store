import { expect, type Locator, type Page } from "@playwright/test";

export async function go(page: Page, path: string) {
  await page.goto(path);
  await page.locator("html[data-shop-ready=true] main").waitFor();
}

export async function fillCart(page: Page, count = 3) {
  await go(page, "/catalog/paket-vpp");
  const cards = page.locator(".product-grid .product-card");
  for (let i = 0; i < count; i++) {
    await cards
      .nth(i)
      .getByRole("button", { name: "В корзину", exact: true })
      .click();
  }
  await go(page, "/cart");
  await expect(page.locator(".ck-line")).toHaveCount(count);
}

export async function selectMethod(page: Page, group: string, method: string) {
  await page
    .getByRole("group", { name: group, exact: true })
    .locator("label")
    .filter({ hasText: method })
    .click();
}

// Chromium supplies native touch input over CDP. WebKit's Playwright API
// exposes native tap and pointer drag; the latter exercises the same PointerEvent path.
export async function drag(
  page: Page,
  target: Locator,
  fraction: number,
  chromium: boolean,
) {
  await target.scrollIntoViewIfNeeded();
  // Native input uses viewport coordinates. Wait until the route transition has
  // exposed the row/gallery to hit testing, just as Playwright does for taps.
  await expect
    .poll(() =>
      target.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        const hit = document.elementFromPoint(
          rect.right - 12,
          rect.top + rect.height / 2,
        );
        return hit !== null && el.contains(hit);
      }),
    )
    .toBe(true);
  const box = await target.boundingBox();
  if (!box) throw Error("Элемент для жеста не виден");
  const x = box.x + box.width - 12,
    y = box.y + box.height * 0.5;
  const end = x - fraction * box.width;
  if (!chromium) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(end, y, { steps: 14 });
    await page.mouse.up();
    return;
  }
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let step = 1; step <= 10; step++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + ((end - x) * step) / 10, y }],
      });
      await page.waitForTimeout(17);
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } finally {
    await cdp.detach();
  }
}

export async function hold(page: Page, target: Locator, ms: number) {
  await target.scrollIntoViewIfNeeded();
  const b = await target.boundingBox();
  if (!b) throw Error("Кнопка удержания не видна");
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  try {
    await page.waitForTimeout(ms);
  } finally {
    await page.mouse.up();
  }
}
