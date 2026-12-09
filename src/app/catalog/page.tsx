import { RouteTransition } from "@/components/layout/RouteTransition";
import { catalog } from "@/lib/api/catalog";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { CategoryTiles } from "@/components/catalog/CategoryTiles";
import { ProductRail } from "@/components/catalog/ProductRail";
import { pageMeta } from "@/lib/seo/metadata";
export const metadata = pageMeta(
  "Каталог упаковки",
  "Упаковка от завода, размеры, фасовки и цены по категориям.",
  "/catalog",
);
export default async function CatalogPage() {
  const [categories, products] = await Promise.all([
    catalog.getCategories(),
    catalog.getPopular(),
  ]);
  return (
    <RouteTransition menuPath="/catalog">
      <>
        <Breadcrumbs items={[{ label: "Каталог" }]} />
        <div className="home-stack">
          <h1>Каталог продукции</h1>
          <CategoryTiles categories={categories} expanded />
          <ProductRail title="Самые популярные" products={products} />
        </div>
      </>
    </RouteTransition>
  );
}
