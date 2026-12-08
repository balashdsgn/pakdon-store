import type { Product, ProductListItem } from "@/lib/api/types";
import { ProductView } from "./ProductView";
import { ProductRail } from "@/components/catalog/ProductRail";

export interface ProductScreenData {
  product: Product;
  initialVariantId: string;
  related: ProductListItem[];
}
export function ProductContent({
  data,
  active = true,
  syncLocation = true,
}: {
  data: ProductScreenData;
  active?: boolean;
  syncLocation?: boolean;
}) {
  return (
    <div className="home-stack product-content">
      <ProductView
        product={data.product}
        initialVariantId={data.initialVariantId}
        active={active}
        syncLocation={syncLocation}
      />
      <ProductRail title="С этим товаром покупают" products={data.related} />
    </div>
  );
}
