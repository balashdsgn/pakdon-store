import { expect, test } from "@playwright/test";
import { go, drag } from "./iteration-helpers";

test("главная показывает все категории, равные точки и паузу после взаимодействия", async ({
  page,
  isMobile,
  browserName,
}) => {
  await page.clock.install();
  await go(page, "/");
  const tiles = page.locator(".category-strip .category-tile");
  await expect(tiles).toHaveCount(13);
  if (!isMobile) {
    const rows = await tiles.evaluateAll(
      (nodes) =>
        new Set(nodes.map((el) => Math.round(el.getBoundingClientRect().top)))
          .size,
    );
    expect(rows).toBe(3);
  }
  const hero = page.locator(".hero-carousel");
  if (isMobile)
    await drag(
      page,
      hero.locator(".hero-window"),
      0.7,
      browserName === "chromium",
    );
  else await hero.getByRole("button", { name: "Следующий баннер" }).click();
  const active = hero.locator('.slide-dots [aria-pressed="true"]');
  await expect(active).not.toHaveAttribute("aria-label", "Баннер 1");
  const chosen = await active.getAttribute("aria-label");
  await page.clock.fastForward(9900);
  await expect(active).toHaveAttribute("aria-label", chosen!);
  await page.clock.fastForward(200);
  await page.clock.fastForward(6200);
  await expect(active).not.toHaveAttribute("aria-label", chosen!);
  const sizes = await hero
    .locator(".slide-dots i")
    .evaluateAll((nodes) =>
      nodes.map((n) => [
        n.getBoundingClientRect().width,
        n.getBoundingClientRect().height,
      ]),
    );
  expect(sizes.every(([w, h]) => w === h && w === sizes[0]![0])).toBe(true);
});

test("кнопка карточки сохраняет края счётчика на ПК и расширяется на телефоне", async ({
  page,
  isMobile,
}) => {
  await go(page, "/");
  const card = page.locator(".product-card").first();
  const morph = card.locator(".buy-morph");
  const initial = await morph.boundingBox();
  await morph.getByRole("button", { name: "В корзину", exact: true }).click();
  await expect(morph).toHaveAttribute("data-filled", "true");
  await page.waitForTimeout(330);
  const width = (await morph.boundingBox())!.width;
  if (isMobile) expect(width).toBeGreaterThan(initial!.width + 4);
  else {
    expect(Math.abs(initial!.width - width)).toBeLessThan(1);
    const sides = async () =>
      morph
        .locator(".stepper > button")
        .evaluateAll((nodes) =>
          nodes.map((el) => el.getBoundingClientRect().x),
        );
    const start = await sides();
    await page.evaluate(() => {
      const key = "pad-shop-cart-v1";
      const cart = JSON.parse(localStorage.getItem(key)!);
      cart.state.lines[0].packs = 999;
      localStorage.setItem(key, JSON.stringify(cart));
    });
    await page.reload();
    await expect(morph.locator(".step-count")).toContainText("999");
    const final = await sides();
    final.forEach((value, i) =>
      expect(Math.abs(value - start[i]!)).toBeLessThan(1),
    );
    expect((await morph.boundingBox())!.width).toBe(width);
  }
});
