import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mockCatalog } from "@/lib/api/mock/catalog";
import {
  measureAnnotations,
  measureLabels,
  measureSchemas,
} from "@/lib/catalog/measurements";
import { plural } from "@/lib/format";
import {
  formatLineQuantity,
  formatPack,
  formatPriceUnit,
} from "@/lib/format/pack";
import photoIndex from "../../scripts/pakdon-photo-index.json";
import calibration from "../../docs/audit/measure-calibration.json";

const products = await mockCatalog.getAllProducts();
const variants = products.flatMap((p) => p.variants);
const variant = (article: string) => {
  const item = variants.find((v) => v.article === article);
  if (!item) throw new Error(article);
  return item;
};

describe("единицы и фасовка", () => {
  it("форматирует единицы, коробки и упаковки с одной точкой", () => {
    expect(
      ["шт", "шт.", "рул", "кор", "м²", "кг"].map(formatPriceUnit),
    ).toEqual(["шт.", "шт.", "рул.", "кор.", "м²", "кг"]);
    expect(
      formatPack({ packQty: 1000, unit: "шт", packUnitLabel: "уп." }),
    ).toBe("1\u00a0000 шт. / уп.");
    expect(formatPack({ packQty: 36, unit: "шт", packUnitLabel: "кор." })).toBe(
      "36 шт. / кор.",
    );
    expect(formatLineQuantity({ packQty: 1500, unit: "шт" }, 3)).toBe(
      "4\u00a0500 шт.",
    );
  });
  it("выводит площадь или массу и ширину одного рулона", () => {
    const roll = variant("PAD-D-BASIC-1.2x100"),
      foil = variant("PAD-ISO-AL183-1.2x25");
    expect(formatPack(roll)).toBe("120 м² в рулоне");
    expect(formatPack(foil)).toBe("30 м² в рулоне");
    expect(formatPack(variant("PAD-STR-1.8-H"))).toBe("1,8 кг · 500 мм");
    expect(formatPack(variant("PAD-STR-15-M"))).toBe("15 кг");
    expect(formatPack({ packQty: 1, unit: "рул" })).toBe("");
    expect(formatLineQuantity({ ...roll, unit: "рул" }, 2)).toBe(
      "2 рулона · 240 м²",
    );
    expect(formatLineQuantity({ packQty: 1, unit: "рул" }, 1)).toBe("1 рулон");
    expect(formatLineQuantity({ packQty: 1, unit: "рул" }, 12)).toBe(
      "12 рулонов",
    );
    expect(plural(22, ["слой", "слоя", "слоёв"])).toBe("слоя");
  });
  it("передаёт короткое название варианта и читаемые значения всех осей", async () => {
    const item = (await mockCatalog.getProducts({ q: "PAD-KRAFT-150x210" }))
      .items[0]!;
    expect(item.shortName).toBe("Пакет ВПП крафт 150×210\u00a0мм");
    expect(item.name).toContain("из белого крафта");
    const axes = products.flatMap((p) => p.variantAxes);
    const filters = (await mockCatalog.getCategories()).flatMap(
      (c) => c.filters,
    );
    for (const axis of [...axes, ...filters])
      for (const option of axis.values)
        expect(option.label).not.toMatch(/^\d+([.,]\d+)?$/);
    const chips = await mockCatalog.getProducts({
      category: "vpp-plenka",
      options: { bubble: "25" },
    });
    expect(chips.items.length).toBeGreaterThan(0);
    expect(chips.items.every((c) => c.options.bubble === "25")).toBe(true);
  });
});

describe("измерения и фотографии", () => {
  it("использует чистый рендер верного типа на каждой позиции", () => {
    for (const v of variants) {
      expect(v.images[0]?.src).toBe(`/images/catalog/${v.art}.webp`);
      expect(measureSchemas[v.art!]?.length).toBeGreaterThan(0);
      expect(new Set(v.images.map((i) => i.src)).size).toBe(v.images.length);
      expect(v.images.every((i) => !i.src.endsWith("-measured.webp"))).toBe(
        true,
      );
    }
  });
  it("меняет числа на общей схеме и измеряет внешнюю сторону конверта", () => {
    const p15 = variant("PAD-VPP-15x15-N"),
      p30 = variant("PAD-VPP-30x30-N");
    expect(p15.art).toBe(p30.art);
    expect(
      measureLabels(p15.art, p15.measurements).map((i) => i.value),
    ).toEqual(["15 см", "15 см"]);
    expect(
      measureLabels(p30.art, p30.measurements).map((i) => i.value),
    ).toEqual(["30 см", "30 см"]);
    const kraft = variant("PAD-KRAFT-150x210");
    expect(kraft.options.width).toBe("150");
    expect(
      measureLabels(kraft.art, kraft.measurements).map((i) => i.value),
    ).toEqual(["170 мм", "220 мм"]);
    expect(measureAnnotations(kraft)[0]?.text).toBe("Клеевой слой");
    expect(measureAnnotations(p30)).toEqual([]);
  });
  it("подставляет 217 м только у заводской карточки ручного рулона 1,8 кг", () => {
    const labels = (article: string) => {
      const v = variant(article);
      return Object.fromEntries(
        measureLabels(v.art, v.measurements).map((i) => [
          i.guide.axis,
          i.value,
        ]),
      );
    };
    expect(labels("PAD-STR-1.8-H")).toEqual({
      width: "500 мм",
      mass: "1,8 кг",
      winding: "217 м",
    });
    expect(labels("PAD-STR-2-H")).toEqual({ width: "500 мм", mass: "2 кг" });
    expect(labels("PAD-STR-15-M")).toEqual({ mass: "15 кг" });
    expect(labels("PAD-ROLL-LARGE")).toEqual({});
  });
  it("удерживает линии в исходном холсте и подтверждает их по разности пикселей", () => {
    for (const [art, guides] of Object.entries(measureSchemas)) {
      for (const g of guides)
        for (const n of [g.x1, g.y1, g.x2, g.y2, g.label.x, g.label.y]) {
          expect(n).toBeGreaterThanOrEqual(0);
          expect(n).toBeLessThanOrEqual(716);
        }
      const report = calibration.art[art as keyof typeof calibration.art];
      if (report.figmaFrame)
        for (const rail of report.rails)
          expect(rail.inkHits / rail.samples).toBeGreaterThan(0.8);
    }
  });
  it("проверяет хеш, размер WebP и привязку каждого исходного фото", () => {
    expect(new Set(photoIndex.map((x) => x.webpSha256)).size).toBe(
      photoIndex.length,
    );
    for (const entry of photoIndex) {
      const actual = readFileSync(`public${entry.asset.src}`);
      expect(createHash("sha256").update(actual).digest("hex")).toBe(
        entry.webpSha256,
      );
      expect(entry.asset.width).toBe(1200);
      expect(
        variants.some((v) =>
          v.images.some((img) => img.src === entry.asset.src),
        ),
      ).toBe(true);
    }
    expect(
      variants.filter((v) =>
        v.images.some((i) => i.src.startsWith("/images/pakdon/")),
      ),
    ).toHaveLength(106);
  });
});
