import { expect, it } from "vitest";
import { mockCatalog } from "@/lib/api/mock/catalog";
import {
  selectVariant,
  matchingOption,
  productSpecs,
} from "@/lib/catalog/variant";
it("разрешает прямой URL, параметры размеров и запасной вариант без чужих характеристик", async () => {
  const p = (await mockCatalog.getProduct("paket-vpp"))!;
  const selected = selectVariant(
    p,
    new URLSearchParams("w=30&l=30&valve=without"),
  );
  expect(selected.article).toBe("PAD-VPP-30x30-N");
  expect(
    selectVariant(p, new URLSearchParams(`v=${selected.id}&w=10`)).id,
  ).toBe(selected.id);
  expect(selectVariant(p, new URLSearchParams("v=missing")).article).toBe(
    "PAD-VPP-15x20-V",
  );
  const width = p.variantAxes.findIndex((a) => a.code === "width");
  expect(matchingOption(p, selected, width, "35")?.options.width).toBe("35");
  const sealed = p.variants.find((v) => v.article === "PAD-VPP-15x20-V")!;
  const rows = productSpecs(sealed);
  expect(rows.filter((r) => r.label.includes("Клапан"))).toEqual([
    { label: "Клапан", value: "С клеевым слоем, 5 см" },
  ]);
  expect(rows.at(-1)?.value).toBe(sealed.article);
  const stretch = (await mockCatalog.getProduct("stretch-plenka"))!;
  const machine = stretch.variants.find((v) => v.options.cover === "machine")!;
  expect(
    productSpecs(machine).some(
      (s) => s.label === "Ширина" || s.label === "Длина намотки",
    ),
  ).toBe(false);
});
