import { expect, test } from "@playwright/test";
import { go } from "./iteration-helpers";

test("настольная подсказка выравнивает цену справа по нижней строке фасовки", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Проверка выпадающего списка настольного поиска");
  await page.setViewportSize({ width: 1440, height: 900 });
  const base = {
    image: "/images/editorial/bag-size.webp",
    group: "Товары",
    unit: "шт.",
    pack: "1 000 шт. / уп.",
  };
  await page.route("**/api/search?*", (route) =>
    route.fulfill({
      json: {
        total: 2,
        items: [
          {
            ...base,
            label: "Пакет ВПП 15×20 см",
            href: "/catalog/paket-vpp?size=15",
            price: 4.99,
          },
          {
            ...base,
            label:
              "Пакет из воздушно-пузырчатой плёнки с клеевым клапаном для доставки хрупких товаров, 45×55 см",
            href: "/catalog/paket-vpp?size=45",
            price: 15.49,
            oldPrice: 21.59,
          },
        ],
      },
    }),
  );
  await go(page, "/");
  await page
    .getByRole("combobox", { name: "Поиск по магазину" })
    .filter({ visible: true })
    .first()
    .fill("пакет");
  const rows = page.getByRole("listbox").getByRole("option");
  await expect(rows).toHaveCount(2);
  const geometry = await rows.evaluateAll((items) =>
    items.map((row) => {
      const title = row.querySelector<HTMLElement>(".suggest-title")!;
      const pack = row.querySelector("small:not(.price-unit)")!;
      const price = row.querySelector(".search-price")!.getBoundingClientRect();
      const amounts = Array.from(
        row.querySelectorAll(".search-price > *"),
        (part) => part.getBoundingClientRect(),
      );
      const textRange = document.createRange();
      textRange.selectNodeContents(pack);
      const packText = textRange.getBoundingClientRect();
      const label = title.getBoundingClientRect();
      const box = row.getBoundingClientRect();
      const style = getComputedStyle(row);
      return {
        photo: row.querySelector("img")!.getBoundingClientRect().width,
        titleLines:
          label.height / parseFloat(getComputedStyle(title).lineHeight),
        packIndent: packText.left - label.left,
        packGap: pack.getBoundingClientRect().top - label.bottom,
        priceLeft: price.left,
        textRight: label.right,
        priceRight: price.right,
        rowRight: box.right - parseFloat(style.paddingRight),
        baselineDifference: price.bottom - pack.getBoundingClientRect().bottom,
        sharedPriceLine:
          Math.min(...amounts.map((part) => part.bottom)) -
          Math.max(...amounts.map((part) => part.top)),
      };
    }),
  );
  expect(geometry[0]!.titleLines).toBeCloseTo(1);
  expect(geometry[1]!.titleLines).toBeCloseTo(2);
  for (const row of geometry) {
    expect(row.photo).toBeCloseTo(48, 0);
    expect(Math.abs(row.packIndent)).toBeLessThan(1);
    expect(row.packGap).toBeCloseTo(4, 0);
    expect(row.priceLeft).toBeGreaterThan(row.textRight);
    expect(Math.abs(row.priceRight - row.rowRight)).toBeLessThan(1);
    expect(Math.abs(row.baselineDifference)).toBeLessThan(1);
    expect(row.sharedPriceLine).toBeGreaterThan(0);
  }
  expect(
    Math.abs(geometry[0]!.priceRight - geometry[1]!.priceRight),
  ).toBeLessThan(1);
});
