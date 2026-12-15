import { expect, type Locator, type Page } from "@playwright/test";

// Chromium supports native touch input over CDP. WebKit exposes taps and
// pointer drags, so it covers the sheet's pointer path.
export async function swipeDown(
  page: Page,
  target: Locator,
  chromium: boolean,
  distance = 220,
) {
  await expect(target).toBeInViewport();
  await expect
    .poll(() =>
      target.evaluate(
        (node, dy) => node.getBoundingClientRect().top + dy < innerHeight,
        distance,
      ),
    )
    .toBe(true);
  const { x, y } = await target.evaluate((node, dy) => {
    const box = node.getBoundingClientRect();
    const top = Math.max(0, box.top);
    const bottom = Math.min(innerHeight - dy - 1, box.bottom);
    if (bottom <= top) throw new Error("Недостаточно места для свайпа");
    return { x: box.left + box.width / 2, y: top + (bottom - top) / 3 };
  }, distance);
  if (!chromium) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + distance, { steps: 12 });
    await page.mouse.up();
    return;
  }
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let step = 1; step <= 12; step++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x, y: y + (distance * step) / 12 }],
      });
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } finally {
    await cdp.detach();
  }
}
