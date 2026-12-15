import { expect, test } from "@playwright/test";
import { go } from "./iteration-helpers";

test("вариант сохраняет сетку, а описание раскрывается из прежнего текста", async ({
  page,
}) => {
  await go(
    page,
    "/product/paket-vpp?w=30&l=30&valve=without&v=pad-vpp-30x30-n",
  );
  const segments = page.locator(".variants fieldset");
  const before = await segments.evaluateAll((nodes) =>
    nodes.map((el) => [
      el.getBoundingClientRect().width,
      el.getBoundingClientRect().height,
      el.querySelectorAll("button").length,
    ]),
  );
  const sampled = await page.evaluateHandle(() => ({
    shifts: [] as number[],
    intermediate: [] as number[],
    observe: null as PerformanceObserver | null,
  }));
  await sampled.evaluate((b) => {
    if (PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
      b.observe = new PerformanceObserver((entries) => {
        for (const entry of entries.getEntries() as (PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        })[]) {
          if (!entry.hadRecentInput) b.shifts.push(entry.value);
        }
      });
      b.observe.observe({ type: "layout-shift", buffered: false });
    }
    const start = performance.now();
    function frame() {
      const node = document.querySelector(
        ".product-pricing .variant-value > div",
      );
      if (node) b.intermediate.push(Number(getComputedStyle(node).opacity));
      if (performance.now() - start < 1800) requestAnimationFrame(frame);
    }
    frame();
  });
  await segments
    .first()
    .getByRole("button", { name: "35 см", exact: true })
    .click();
  await expect(page.locator("h1")).toContainText("35×");
  await page.waitForTimeout(360);
  const after = await segments.evaluateAll((nodes) =>
    nodes.map((el) => [
      el.getBoundingClientRect().width,
      el.getBoundingClientRect().height,
      el.querySelectorAll("button").length,
    ]),
  );
  expect(after).toEqual(before);
  const observations = await sampled.evaluate((b) => {
    b.observe?.disconnect();
    return { shifts: b.shifts, intermediate: b.intermediate };
  });
  expect(observations.shifts.reduce((a, b) => a + b, 0)).toBe(0);
  expect(observations.intermediate.some((n) => n > 0 && n < 1)).toBe(true);
  await sampled.dispose();
  const fog = page.locator(".specs-fog");
  const button = page.getByRole("button", { name: "Показать полностью" });
  await button.scrollIntoViewIfNeeded();
  const height = () => fog.evaluate((el) => el.getBoundingClientRect().height);
  const first = await height();
  await button.click();
  await page.waitForTimeout(100);
  const middle = await height();
  await page.waitForTimeout(420);
  expect(middle).toBeGreaterThan(first);
  expect(middle).toBeLessThan(await height());
  await expect(
    page.locator(".product-photo-badges,.product-sticky"),
  ).toHaveCount(0);
  await expect(
    page.locator(".product-tier-tags .badge[data-active=true]"),
  ).toHaveCount(0);
});

test("перехваченный товар хранит предыдущий экран и собственный скролл", async ({
  page,
  isMobile,
}) => {
  await go(page, "/catalog/paket-vpp");
  const card = page.locator(".catalog-grid .product-card").nth(4);
  await card.locator("h3 a").click();
  const current = page.locator('.product-sheet-panel[data-current="true"]');
  await expect(current.locator(".product-page")).toBeVisible();
  const first = page.url();
  const second = current.locator(".product-rail h3 a").first();
  await second.scrollIntoViewIfNeeded();
  const originalScroll = await current
    .locator(".product-sheet-scroll")
    .evaluate((el) => el.scrollTop);
  await second.click();
  await expect(page.locator(".product-sheet-panel")).toHaveCount(2);
  await expect.poll(() => page.url()).not.toBe(first);
  if (isMobile) {
    await expect(current).toHaveAttribute("aria-modal", "true");
    await expect(page.locator("header.site-head")).toBeHidden();
    await expect
      .poll(async () => (await current.boundingBox())!.y)
      .toBeLessThan(32);
    await current
      .getByRole("button", { name: "Закрыть карточку товара" })
      .click();
  } else {
    const share = current.getByRole("button", { name: "Поделиться товаром" });
    const box = await share.boundingBox();
    expect(Math.abs(box!.width - box!.height)).toBeLessThan(1);
    await page.goBack();
  }
  await expect(page).toHaveURL(first);
  await expect(page.locator(".product-sheet-panel")).toHaveCount(1);
  if (isMobile) {
    await expect
      .poll(() =>
        page.evaluate(() =>
          parseFloat(document.body.style.getPropertyValue("--bottom-bar-h")),
        ),
      )
      .toBeGreaterThan(0);
    expect(
      await current
        .locator(".product-sheet-scroll")
        .evaluate((el) => el.scrollTop),
    ).toBeCloseTo(originalScroll, 0);
  }
  await page.goBack();
  await expect(page.locator(".product-sheet-panel")).toHaveCount(0);
});

test("краевой жест закрывает товар, свайп галереи не закрывает", async ({
  page,
  isMobile,
  browserName,
}) => {
  test.skip(!isMobile, "Жест мобильного экрана");
  await go(page, "/catalog/paket-vpp");
  await page.locator(".catalog-grid .product-card h3 a").first().click();
  const panel = page.locator('.product-sheet-panel[data-current="true"]');
  await expect(panel.locator(".photo-tools")).toBeVisible();
  await page.waitForTimeout(450);
  const viewport = page.viewportSize()!;
  const swipe = async (x: number, end: number, y: number, slow = false) => {
    if (browserName !== "chromium") {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(end, y, { steps: 10 });
      await page.mouse.up();
      return;
    }
    const cdp = await page.context().newCDPSession(page);
    try {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      for (let n = 1; n <= 10; n++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: x + ((end - x) * n) / 10, y }],
        });
        if (slow) await page.waitForTimeout(22);
      }
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    } finally {
      await cdp.detach();
    }
  };
  const photo = await panel
    .locator(".product-gallery-slide")
    .first()
    .boundingBox();
  await swipe(
    viewport.width * 0.8,
    viewport.width * 0.25,
    photo!.y + photo!.height * 0.6,
    true,
  );
  await expect(
    panel.locator(".product-gallery-dots button").nth(1),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(panel.locator(".product-gallery-slide").first()).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  await expect(panel.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(panel.locator(".main-photo").getByRole("heading")).toHaveCount(
    0,
  );
  if (browserName === "chromium") {
    await swipe(6, 23, 200, true);
    await page.waitForTimeout(350);
    await expect(panel).toBeVisible();
  }
  await swipe(6, viewport.width * 0.6, 200, true);
  await expect(panel).toHaveCount(0);
  await expect(page).toHaveURL(/\/catalog\/paket-vpp/);
});
