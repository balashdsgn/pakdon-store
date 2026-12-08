import { ProductSheetEntry } from "@/components/product/ProductSheetEntry";
import {
  getProductScreen,
  type ProductRouteProps,
} from "@/lib/catalog/product-screen";
import "@/styles/product.css";

export default async function InterceptedProduct(props: ProductRouteProps) {
  return <ProductSheetEntry data={await getProductScreen(props)} />;
}
