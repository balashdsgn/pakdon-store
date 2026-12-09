import { describe, expect, it } from "vitest";
import { mockCatalog } from "../../src/lib/api/mock/catalog";
import {
  formatMoney,
  formatNumber,
  phoneHref,
  plural,
} from "../../src/lib/format";

// Check the public repository, including prices that differ between the source's home and product pages.
describe("ассортимент и фасовка", () => {
  it("использует уникальные артикулы и выставляет счётчики по реально доступным карточкам", async () => {
    const [products, categories, grid] = await Promise.all([
      mockCatalog.getAllProducts(),
      mockCatalog.getCategories(),
      mockCatalog.getProducts({ pageSize: 1000 }),
    ]);
    const variants = products.flatMap((p) => p.variants);
    expect(new Set(variants.map((v) => v.article)).size).toBe(variants.length);
    expect(new Set(variants.map((v) => v.id)).size).toBe(variants.length);
    expect(categories.filter((c) => c.productCount === 0)).toHaveLength(11);
    expect(categories.reduce((sum, c) => sum + c.productCount, 0)).toBe(
      grid.total,
    );
    expect(grid.total).toBe(113);
    expect(
      variants.every(
        (v) =>
          Number.isInteger(v.packQty) && v.packQty >= 1 && v.pricePerUnit > 0,
      ),
    ).toBe(true);
    expect(
      variants.every((v) => v.images.length >= 2 && v.externalId1C === null),
    ).toBe(true);
    expect(variants.filter((v) => v.source.demo)).toHaveLength(6);
    expect(
      variants.every(
        (v) => v.source.demo || v.source.url?.startsWith("https://pakdon.ru/"),
      ),
    ).toBe(true);
  });
  it("передаёт в карточку именно выбранный вариант и цену за единицу", async () => {
    const { items } = await mockCatalog.getProducts({ q: "PAD-VPP-15x20-V" });
    expect(items).toHaveLength(1);
    const first = items[0]!;
    expect(first.pricePerUnit).toBe(4.99);
    expect(first.packQty).toBe(1000);
    const url = new URL(first.href, "https://example.test");
    expect(url.searchParams.get("w")).toBe("15");
    expect(url.searchParams.get("valve")).toBe("with");
    expect(url.searchParams.get("v")).toBe(first.variantId);
    expect(first.pricePerUnit * first.packQty).toBe(4990);
    const tape = (await mockCatalog.getProducts({ q: "PAD-TAPE-48x66-38" }))
      .items[0];
    expect(tape).toMatchObject({
      packQty: 36,
      pricePerUnit: 51.1,
      packUnitLabel: "кор.",
    });
  });
  it("показывает для конвертов внутренний размер в миллиметрах, фильтр категории сравнивает сантиметры", async () => {
    const { items } = await mockCatalog.getProducts({
      category: "paket-vpp",
      width: "15",
      length: "21",
      cover: "kraft",
    });
    expect(items.map((i) => i.article)).toEqual(["PAD-KRAFT-150x210"]);
    expect(items[0]?.options.width).toBe("150");
    const family = await mockCatalog.getProduct("paket-vpp-kraft");
    const size = family?.variants.find(
      (v) => v.article === "PAD-KRAFT-150x210",
    );
    expect(size?.characteristics).toContainEqual(
      expect.objectContaining({ label: "Ширина снаружи", value: "170 мм" }),
    );
  });
  it("отбирает товар по синониму, наличию, цене и сохраняет отличия соседних страниц", async () => {
    const alias = await mockCatalog.getProducts({
      q: "пупырка",
      category: "paket-vpp",
      sort: "price_asc",
      pageSize: 2,
    });
    const page2 = await mockCatalog.getProducts({
      q: "пупырка",
      category: "paket-vpp",
      sort: "price_asc",
      page: 2,
      pageSize: 2,
    });
    expect(alias.total).toBeGreaterThan(2);
    expect(alias.items.map((i) => i.article)).not.toContain(
      page2.items[0]?.article,
    );
    expect(page2.items[0]!.pricePerUnit).toBeGreaterThanOrEqual(
      alias.items[1]!.pricePerUnit,
    );
    expect((await mockCatalog.getProducts({ q: "стретч" })).total).toBe(3);
    expect(
      (await mockCatalog.getProducts({ q: "неттакоготовара" })).total,
    ).toBe(0);
    expect(
      (
        await mockCatalog.getProducts({
          category: "skotch",
          options: { color: "brown" },
          inStock: true,
        })
      ).total,
    ).toBe(0);
    const cheap = await mockCatalog.getProducts({
      minPrice: 2,
      maxPrice: 3,
      pageSize: 1000,
    });
    expect(
      cheap.items.every((v) => v.pricePerUnit >= 2 && v.pricePerUnit <= 3),
    ).toBe(true);
    expect(await mockCatalog.getPopular()).toHaveLength(10);
    expect(await mockCatalog.getDiscounted()).toHaveLength(8);
  });
});
describe("форматы витрины", () => {
  it("различает цену за единицу, сумму на кнопке и формат телефона", () => {
    expect(formatMoney(5.24)).toBe("5,24\u00a0₽");
    expect(formatMoney(18000, 0)).toBe("18\u00a0000\u00a0₽");
    expect(formatNumber(1500)).toBe("1\u00a0500");
    expect(phoneHref("+7 (863) 322-44-08")).toBe("tel:+78633224408");
    expect(
      [1, 2, 5, 11, 21].map((x) =>
        plural(x, "упаковка", "упаковки", "упаковок"),
      ),
    ).toEqual(["упаковка", "упаковки", "упаковок", "упаковок", "упаковка"]);
  });
});
