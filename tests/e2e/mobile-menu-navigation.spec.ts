import { expect, test } from "@playwright/test";
import { go } from "./iteration-helpers";

test.skip(({ isMobile }) => !isMobile, "Мобильное меню");

test("меню дожидается выбранного экрана при двух последовательных нажатиях", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let first!: () => void, second!: () => void;
  const older = new Promise<void>((resolve) => (first = resolve));
  const latest = new Promise<void>((resolve) => (second = resolve));
  await page.route(
    (url) => ["/articles", "/calculator"].includes(url.pathname),
    async (route) => {
      await (new URL(route.request().url()).pathname === "/articles"
        ? latest
        : older);
      await route.continue().catch(() => undefined);
    },
  );
  const button = page.locator(".burger-button"),
    menu = page.locator("#mobile-menu");
  try {
    await go(page, "/catalog");
    await button.click();
    await expect
      .poll(() =>
        menu.evaluate((el) =>
          Number(getComputedStyle(el).getPropertyValue("--menu-reveal")),
        ),
      )
      .toBe(1);

    const trace = await page.evaluateHandle(() => {
      const samples: {
        t: number;
        ready: boolean;
        state?: string;
        shade: number;
        top: number;
        reveal: number;
      }[] = [];
      let id = 0;
      const sample = () => {
        const panel = document.querySelector<HTMLElement>("#mobile-menu");
        const head = document.querySelector("header.site-head")!;
        samples.push({
          t: performance.now(),
          ready: !!document
            .querySelector('[data-menu-page="/articles"]')
            ?.getClientRects().length,
          state: panel?.dataset.state,
          shade: Number(
            getComputedStyle(document.querySelector(".menu-scrim")!).opacity,
          ),
          top: head.getBoundingClientRect().top,
          reveal: Number(
            getComputedStyle(head).getPropertyValue("--menu-reveal"),
          ),
        });
        id = requestAnimationFrame(sample);
      };
      sample();
      return {
        finish() {
          cancelAnimationFrame(id);
          return samples;
        },
      };
    });
    await menu.locator('a[href="/calculator"]').click({ noWaitAfter: true });
    await menu.locator('a[href="/articles"]').click({ noWaitAfter: true });
    first();
    await page.waitForTimeout(400);
    await expect(menu).toHaveAttribute("data-state", "open");
    await expect(page.locator(".menu-scrim")).toHaveCSS("opacity", "1");
    second();
    await expect(page.locator('[data-menu-page="/articles"]')).toBeVisible();
    await expect(menu).toHaveCount(0);
    const rows = await trace.evaluate((trace) => trace.finish());
    await test
      .info()
      .attach("menu-frames", {
        body: JSON.stringify(rows),
        contentType: "application/json",
      });
    const ready = rows.findIndex((row) => row.ready);
    const close = rows.findIndex((row) => row.state === "closed");
    expect(ready).toBeGreaterThan(0);
    expect(close).toBeGreaterThan(ready + 1);
    expect(rows[close]!.t - rows[ready]!.t).toBeGreaterThanOrEqual(90);
    expect(
      rows
        .slice(0, close)
        .every((row) => row.shade >= 0.99 && row.reveal >= 0.99),
    ).toBe(true);
    expect(
      rows
        .filter((row) => row.state)
        .every((row) => Math.abs(row.top - rows[0]!.top) < 1.1),
    ).toBe(true);
    const fading = rows.slice(close).filter((row) => row.state);
    expect(
      fading.some(
        (row) =>
          row.shade < 0.9 &&
          row.shade > 0.1 &&
          row.reveal < 0.99 &&
          row.reveal > 0,
      ),
    ).toBe(true);
    await expect(button).toBeFocused();
  } finally {
    first();
    second();
  }
});

test("повторный выбор страницы, Escape и переход назад закрывают меню", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await go(page, "/");
  const button = page.locator(".burger-button"),
    menu = page.locator("#mobile-menu");
  await button.click();
  await menu.locator(".nav-title").click();
  await expect(page).toHaveURL(/\/catalog$/);
  await expect(menu).toHaveCount(0);
  await button.click();
  await menu.locator(".nav-title").click();
  await expect(menu).toHaveCount(0);
  await button.click();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(button).toBeFocused();
  await button.click();
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(menu).toHaveCount(0);
});
