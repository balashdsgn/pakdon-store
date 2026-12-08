import type {
  Product,
  ProductListItem,
  ProductVariant,
  Characteristic,
} from "@/lib/api/types";

export function productItem(
  product: Product,
  variant: ProductVariant,
): ProductListItem {
  const query = new URLSearchParams();
  const { width, length, valve } = variant.options;
  if (width) query.set("w", width);
  if (length) query.set("l", length);
  if (valve) query.set("valve", valve);
  query.set("v", variant.id);
  return {
    id: product.id,
    slug: product.slug,
    categoryId: product.categoryId,
    name: variant.name,
    shortName: variant.shortName,
    art: variant.art,
    measurements: variant.measurements,
    packDetails: variant.packDetails,
    variantId: variant.id,
    article: variant.article,
    externalId1C: product.externalId1C,
    variantExternalId1C: variant.externalId1C,
    images: variant.images,
    pricePerUnit: variant.pricePerUnit,
    oldPricePerUnit: variant.oldPricePerUnit,
    packQty: variant.packQty,
    inStock: variant.available,
    unit: product.unit,
    packUnitLabel: product.packUnitLabel,
    badges: variant.badges,
    href: `/product/${product.slug}?${query}`,
    options: variant.options,
    priceTiers: product.priceTiers,
  };
}
export function selectVariant(
  product: Product,
  params: Pick<URLSearchParams, "get" | "entries">,
): ProductVariant {
  const id = params.get("v");
  const match = id && product.variants.find((v) => v.id === id);
  if (match) return match;
  const axes = new Set(product.variantAxes.map((axis) => axis.code));
  const selected = [...params.entries()]
    .map(
      ([key, value]) =>
        [key === "w" ? "width" : key === "l" ? "length" : key, value] as const,
    )
    .filter(([axis]) => axes.has(axis));
  if (selected.length) {
    const found = product.variants.find((v) =>
      selected.every(([k, value]) => v.options[k] === value),
    );
    if (found) return found;
  }
  return product.variants.find((v) => v.available) ?? product.variants[0]!;
}
export function matchingOption(
  product: Product,
  current: ProductVariant,
  axisIndex: number,
  value: string,
) {
  const axis = product.variantAxes[axisIndex];
  if (!axis) return;
  const before = product.variantAxes.slice(0, axisIndex);
  const score = (other: ProductVariant) =>
    Object.keys(other.options).filter(
      (k) => current.options[k] === other.options[k],
    ).length;
  return product.variants
    .filter(
      (v) =>
        v.available &&
        v.options[axis.code] === value &&
        before.every((a) => v.options[a.code] === current.options[a.code]),
    )
    .sort((a, b) => score(b) - score(a))[0];
}
export function productSpecs(variant: ProductVariant): Characteristic[] {
  const rows = variant.characteristics;
  const result: Characteristic[] = [];
  const flapNames = new Set([
    "Клапан + клеевой слой",
    "Клапан",
    "Клеевой клапан",
  ]);
  const hasAdhesive = rows.some(
    (r) => r.label === "Клеевой клапан" && /^да$/i.test(r.value),
  );
  const flap = rows.find((r) => r.label === "Клапан")?.value;
  const option = variant.options.valve;
  const flapValue =
    option === "without"
      ? "Без клапана"
      : [hasAdhesive || option === "with" ? "С клеевым слоем" : "", flap]
          .filter(Boolean)
          .join(", ");
  for (const row of rows) {
    if (!flapNames.has(row.label)) {
      result.push(row);
      continue;
    }
    if (!result.some((r) => r.label === "Клапан") && flapValue)
      result.push({ label: "Клапан", value: flapValue });
  }
  return [...result, { label: "Артикул", value: variant.article }];
}
