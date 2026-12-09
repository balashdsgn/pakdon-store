import { expect, test } from "@playwright/test";
import { go } from "./iteration-helpers";

test("карточка подгружает соседнее фото после взаимодействия", async ({
  page,
  isMobile,
}) => {
  await go(page, "/catalog/paket-vpp");
  const card = page
    .locator(".product-grid .product-card")
    .filter({
      has: page.locator(".card-photo-slide:nth-child(3)"),
    })
    .first();
  const photos = card.locator(".card-photo-slide img");
  await expect(photos).toHaveCount(1);
  if (isMobile) await card.dispatchEvent("touchstart");
  else await card.dispatchEvent("pointerover", { pointerType: "mouse" });
  await expect(photos).toHaveCount(2);
  await card.getByRole("button", { name: "Фото 2", exact: true }).click();
  await expect(photos.nth(2)).toHaveAttribute("loading", "eager");
});

test("калькулятор загружает пять остальных вариантов при первом фокусе", async ({
  page,
}) => {
  const sources = new Set<string>();
  page.on("request", (request) => {
    const url = new URL(request.url());
    const src = url.searchParams.get("url");
    if (src?.startsWith("/images/calculator/")) sources.add(src);
  });
  await go(page, "/calculator");
  const calc = page.locator(".calculator");
  const photo = calc.locator("img.bag-photo");
  await expect(photo).toHaveCount(1);
  await expect
    .poll(() =>
      photo.evaluate(
        (img: HTMLImageElement) => img.complete && !!img.naturalWidth,
      ),
    )
    .toBe(true);
  expect(sources.size).toBe(1);
  await calc.locator("input").first().focus();
  await expect.poll(() => sources.size).toBe(6);
  await expect(photo).toHaveCount(1);
});

test("следующий баннер начинает загрузку до переключения", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await go(page, "/");
  const slides = page.locator(".hero-slide");
  const next = slides.nth(1).locator("img");
  await expect(slides.nth(0)).toHaveAttribute("aria-hidden", "false");
  await expect(next).toHaveAttribute("fetchpriority", "low");
  await expect
    .poll(() =>
      next.evaluate(
        (img: HTMLImageElement) => img.complete && !!img.naturalWidth,
      ),
    )
    .toBe(true);
});
