import { isPageAvailable } from "../../src/lib/page-availability";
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

test("страницы сохраняют ширину на пяти мобильных размерах, текст и кнопки обложек остаются читаемыми", async ({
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
      "/catalog/teploizolyaciya",
      "/wholesale",
      "/calculator",
      "/articles",
      "/product/paket-vpp",
      "/cart",
    ].filter(isPageAvailable)) {
      await go(page, path);
      await page.evaluate(() => document.fonts.ready);
      const results = await page.evaluate(async () => {
        const collisions: string[] = [];
        for (const box of document.querySelectorAll<HTMLElement>(
          ".promo-banner,.category-hero,.ed-wholesale-hero",
        )) {
          if (box.closest("[inert]")) continue;
          const img = box.querySelector("img");
          if (!img) continue;
          // Offscreen banners remain lazy on WebKit until the test requests them.
          img.loading = "eager";
          await img.decode();
          const surface = box.getBoundingClientRect(),
            art = img.getBoundingClientRect();
          const canvas = document.createElement("canvas");
          canvas.width = 96;
          canvas.height = 96;
          const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
          ctx.drawImage(img, 0, 0, 96, 96);
          const pixels = ctx.getImageData(0, 0, 96, 96).data;
          for (const node of box.querySelectorAll(
            "h1,h2,.promo-copy p,dt,dd,.btn",
          )) {
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const line of range.getClientRects()) {
              if (!line.width || !line.height) continue;
              if (
                line.left < surface.left - 1 ||
                line.right > surface.right + 1 ||
                line.top < surface.top - 1 ||
                line.bottom > surface.bottom + 1
              ) {
                collisions.push("За границей: " + node.textContent);
                continue;
              }
              if (node.matches(".btn")) {
                if (
                  getComputedStyle(node).backgroundColor ===
                    "rgba(0, 0, 0, 0)" &&
                  getComputedStyle(node).backgroundImage === "none"
                )
                  collisions.push(
                    "У кнопки нет собственного фона: " + node.textContent,
                  );
                continue;
              }
              // Transparent PNG margins are part of the layout, not part of the subject.
              // A few glints can sit below lettering. A broad pale object behind white type cannot.
              let light = 0,
                total = 0;
              for (let y = line.top + 1; y < line.bottom; y += 3)
                for (let x = line.left + 1; x < line.right; x += 3) {
                  total++;
                  if (
                    x < art.left ||
                    x >= art.right ||
                    y < art.top ||
                    y >= art.bottom
                  )
                    continue;
                  const px = Math.floor(((x - art.left) / art.width) * 96),
                    py = Math.floor(((y - art.top) / art.height) * 96);
                  const i = 4 * (py * 96 + px);
                  if (
                    pixels[i + 3]! > 215 &&
                    0.2126 * pixels[i]! +
                      0.7152 * pixels[i + 1]! +
                      0.0722 * pixels[i + 2]! >
                      185
                  )
                    light++;
                }
              if (total && light / total > 0.62)
                collisions.push(
                  "Светлое фото под всей строкой: " + node.textContent,
                );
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

test("товар открывается поверх сохранённого списка на телефоне и возвращает к исходной карточке", async ({
  page,
  isMobile,
}) => {
  await go(page, "/catalog/paket-vpp");
  const grid = page.locator(".catalog-grid");
  const link = grid.locator(".product-card h3 a").nth(isMobile ? 5 : 12);
  await link.scrollIntoViewIfNeeded();
  await grid.evaluate((el) => el.setAttribute("data-state-probe", "present"));
  const listY = await page.evaluate(() => window.scrollY);
  await link.click();
  const panel = page.locator('.product-sheet-panel[data-current="true"]');
  await expect(panel).toBeVisible();
  await expect(grid).toHaveAttribute("data-state-probe", "present");
  if (isMobile) {
    await expect(panel).toHaveCSS("position", "fixed");
    await panel.getByRole("button", { name: "Закрыть карточку товара" }).click();
  } else {
    await expect(panel.locator(".product-sticky")).toHaveCount(0);
    await page.goBack();
  }
  await expect(page).toHaveURL(/\/catalog\/paket-vpp/);
  await expect(panel).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(listY, 0);
  await expect(link).toBeInViewport();
});
