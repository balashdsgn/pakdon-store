import type { ProductListItem, ImageAsset } from "@/lib/api/types";

type Family = Pick<
  ProductListItem,
  | "id"
  | "slug"
  | "categoryId"
  | "externalId1C"
  | "packUnitLabel"
  | "unit"
  | "priceTiers"
>;
type Card = Omit<ProductListItem, keyof Family | "images"> & {
  family: number;
  photos: number[];
};
export interface CardPayload {
  families: Family[];
  photos: ImageAsset[];
  cards: Card[];
}

export function packCards(products: ProductListItem[]): CardPayload {
  const families: Family[] = [],
    photos: ImageAsset[] = [];
  const familyIndex = new Map<string, number>(),
    photoIndex = new Map<string, number>();
  function index<T>(value: T, table: T[], ids: Map<string, number>) {
    const key = JSON.stringify(value),
      found = ids.get(key);
    if (found !== undefined) return found;
    const i = table.push(value) - 1;
    ids.set(key, i);
    return i;
  }
  const cards = products.map((p): Card => ({
    family: index(
      {
        id: p.id,
        slug: p.slug,
        categoryId: p.categoryId,
        externalId1C: p.externalId1C,
        packUnitLabel: p.packUnitLabel,
        unit: p.unit,
        priceTiers: p.priceTiers,
      },
      families,
      familyIndex,
    ),
    photos: p.images.map(({ src, alt, width, height }) =>
      index({ src, alt, width, height }, photos, photoIndex),
    ),
    name: p.name,
    shortName: p.shortName === p.name ? undefined : p.shortName,
    art: p.art,
    measurements: p.measurements,
    packDetails: p.packDetails,
    variantId: p.variantId,
    variantExternalId1C: p.variantExternalId1C,
    article: p.article,
    pricePerUnit: p.pricePerUnit,
    oldPricePerUnit: p.oldPricePerUnit,
    packQty: p.packQty,
    inStock: p.inStock,
    badges: p.badges,
    href: p.href,
    options: p.options,
  }));
  return { families, photos, cards };
}
export function unpackCards(data: CardPayload): ProductListItem[] {
  return data.cards.map(({ family, photos, ...card }) => ({
    ...data.families[family]!,
    ...card,
    images: photos.map((i) => data.photos[i]!),
  }));
}
