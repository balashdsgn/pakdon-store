import { expect, test } from "@playwright/test";
import { go } from "./iteration-helpers";

test("обложка обрезает фото в углу, а параметры сохраняют свою ширину", async ({
  page,
  isMobile,
}) => {
  await go(page, "/catalog/paket-vpp");
  const box = page.locator(".category-hero");
  const bounds = await box.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const art = el.querySelector("img")!.getBoundingClientRect();
    const specs = Array.from(el.querySelectorAll("dl > div"), (n) =>
      n.getBoundingClientRect(),
    );
    return {
      right: art.right - rect.right,
      bottom: art.bottom - rect.bottom,
      width: art.width / rect.width,
      gaps: specs
        .slice(1)
        .flatMap((s, i) =>
          Math.abs(s.top - specs[i]!.top) < 1 ? [s.left - specs[i]!.right] : [],
        ),
      gap: parseFloat(getComputedStyle(el.querySelector("dl")!).columnGap),
      opacity: getComputedStyle(el.querySelector("dt")!).opacity,
    };
  });
  expect(Math.abs(bounds.right)).toBeLessThan(1);
  expect(Math.abs(bounds.bottom)).toBeLessThan(1);
  expect(bounds.width).toBeGreaterThan(0);
  expect(bounds.gaps.length).toBeGreaterThan(0);
  for (const gap of bounds.gaps) {
    if (isMobile) expect(gap).toBeGreaterThanOrEqual(bounds.gap - 1);
    else expect(Math.abs(gap - bounds.gap)).toBeLessThan(1);
  }
  expect(bounds.opacity).toBe("0.76");
  await go(page, "/catalog/zip-pakety");
  await expect(page.locator(".category-hero img")).toHaveAttribute(
    "src",
    /category-covers/,
  );
});

test("сортировка показывает выбор, а применённый фильтр — только значение", async ({
  page,
}) => {
  await go(page, "/catalog/paket-vpp");
  const sort = page.getByRole("button", { name: /^Сортировка/ });
  await sort.click();
  const panel = page.getByRole("dialog", { name: "Сортировка" });
  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: "Сначала дешевле" }).click();
  await expect(sort).toHaveAttribute("data-active", "true");
  // Sorting is an icon button; the choice lives in the popup.
  await expect(sort.locator(".sort-caption")).toHaveCount(0);
  await sort.click();
  await panel.getByRole("button", { name: "Сначала дороже" }).click();
  await expect(sort).toHaveAttribute("data-descending", "true");
  await page
    .getByRole("button", { name: "Прозрачный", exact: true })
    .first()
    .click();
  const chip = page.locator(".applied-filters").getByRole("button");
  await expect(chip).toHaveText("Прозрачный");
  await chip.click();
  await expect(page.locator(".applied-filters")).toHaveCount(0);
});
