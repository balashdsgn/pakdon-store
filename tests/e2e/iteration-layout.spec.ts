import { expect, test } from "@playwright/test";
import { go } from "./iteration-helpers";

test("названия карточек читаются полностью, фасовка и фильтры содержат единицы", async ({
  page,
}) => {
  for (const path of [
    "/",
    "/catalog/paket-vpp",
    "/catalog/vpp-plenka",
    "/catalog/stretch",
  ]) {
    await go(page, path);
    const titles = page.locator(".product-card h3");
    expect(await titles.count()).toBeGreaterThan(0);
    const bad = await titles.evaluateAll((els) =>
      els
        .filter((e) => {
          const el = e as HTMLElement;
          const a = el.querySelector("a") ?? el;
          const range = document.createRange();
          range.selectNodeContents(a);
          const text = range.getBoundingClientRect(),
            box = el.getBoundingClientRect();
          return (
            el.scrollHeight > el.clientHeight + 1 ||
            el.scrollWidth > el.clientWidth + 1 ||
            text.bottom > box.bottom + 2 ||
            /…$/.test(el.textContent?.trim() ?? "")
          );
        })
        .map((e) => e.textContent),
    );
    expect(bad, path).toEqual([]);
    await expect(page.locator("main")).not.toContainText(
      /1\s*рул\.?\s*\/\s*рул/i,
    );
    const bare = await page.locator(".filters-row button").allTextContents();
    expect(
      bare.filter((t) => /^\s*\d+(?:[.,]\d+)?\s*$/.test(t)),
      path,
    ).toEqual([]);
  }
});

test("страницы сохраняют ширину на пяти мобильных размерах, текст обложек остаётся вне изображений", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Пять мобильных размеров");
  test.setTimeout(90000);
  for (const width of [320, 360, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of [
      "/",
      "/catalog/paket-vpp",
      "/catalog/teplichnaya-plenka",
      "/wholesale",
      "/calculator",
      "/articles",
      "/product/paket-vpp",
      "/cart",
    ]) {
      await go(page, path);
      await page.evaluate(() => document.fonts.ready);
      const results = await page.evaluate(() => {
        const collisions: string[] = [];
        for (const box of document.querySelectorAll(
          ".promo-banner,.category-hero,.ed-wholesale-hero",
        )) {
          const img = box.querySelector("img");
          if (!img) continue;
          const i = img.getBoundingClientRect();
          for (const node of box.querySelectorAll(
            "h1,h2,.promo-copy p,dt,dd",
          )) {
            const text = document.createRange();
            text.selectNodeContents(node);
            for (const line of text.getClientRects()) {
              if (
                Math.min(i.right, line.right) - Math.max(i.left, line.left) >
                  1 &&
                Math.min(i.bottom, line.bottom) - Math.max(i.top, line.top) > 1
              )
                collisions.push((node.textContent ?? "").trim());
            }
          }
        }
        return { width: document.documentElement.scrollWidth, collisions };
      });
      expect
        .soft(results.width, path + " " + width)
        .toBeLessThanOrEqual(width + 1);
      expect.soft(results.collisions, path + " " + width).toEqual([]);
    }
  }
});

test("карточка и страница товара участвуют в именованном view transition, назад возвращает к списку", async ({
  page,
}) => {
  await page.addInitScript(() => {
    // Observe the browser's real API and delegate the original call unchanged.
    // sessionStorage survives both a client-side navigation and a full reload.
    const original = document.startViewTransition;
    if (typeof original !== "function") return;
    const report = (called = false) => {
      const seen = new Set<string>(
        JSON.parse(
          sessionStorage.getItem("iteration-transition-names") ?? "[]",
        ),
      );
      for (const node of document.querySelectorAll(
        ".product-card [style],.product-card img,.product-card a,.main-photo,.main-photo img,[style*=view-transition]",
      )) {
        const name = getComputedStyle(node).getPropertyValue(
          "view-transition-name",
        );
        if (name.startsWith("product-")) seen.add(name);
      }
      sessionStorage.setItem(
        "iteration-transition-names",
        JSON.stringify([...seen]),
      );
      if (called) sessionStorage.setItem("iteration-native-transition", "true");
    };
    document.startViewTransition = function (
      ...args: Parameters<typeof original>
    ) {
      report(true);
      const transition = original.apply(document, args);
      transition.ready.then(
        () => report(),
        () => undefined,
      );
      return transition;
    };
    document.addEventListener(
      "click",
      () => {
        const end = performance.now() + 800;
        function sample() {
          report();
          if (performance.now() < end) requestAnimationFrame(sample);
        }
        sample();
      },
      true,
    );
  });
  await go(page, "/catalog/paket-vpp");
  const native = await page.evaluate(
    () => typeof document.startViewTransition === "function",
  );
  const link = page.locator(".product-card h3 a").first();
  await link.click();
  await expect(page).toHaveURL(/\/product\//);
  if (native) {
    await expect
      .poll(() =>
        page.evaluate(() =>
          sessionStorage.getItem("iteration-native-transition"),
        ),
      )
      .toBe("true");
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            JSON.parse(
              sessionStorage.getItem("iteration-transition-names") ?? "[]",
            ).length,
        ),
      )
      .toBeGreaterThan(0);
  }
  await page.goBack();
  await expect(page).toHaveURL(/\/catalog\/paket-vpp/);
  await expect(link).toBeInViewport();
});
