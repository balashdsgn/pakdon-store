import type { ProductListItem } from "@/lib/api/types";
import type { CartLine } from "@/store/cart";
export function toCartLine(p: ProductListItem): CartLine {
  return {
    id: p.variantId,
    productId: p.id,
    productSlug: p.slug,
    variantId: p.variantId,
    article: p.article,
    name: p.name,
    shortName: p.shortName,
    packUnitLabel: p.packUnitLabel,
    packDetails: p.packDetails,
    image: p.images[0]?.src ?? "/images/categories/all.webp",
    pricePerUnit: p.pricePerUnit,
    packQty: p.packQty,
    packs: 1,
    unit: p.unit,
    externalId1C: p.externalId1C,
    variantExternalId1C: p.variantExternalId1C,
    priceTiers: p.priceTiers,
  };
}
