import { RouteTransition } from "@/components/layout/RouteTransition";
import { catalog } from "@/lib/api/catalog";
import { getBanners } from "@/lib/api/site";
import { Hero, PromoBanner } from "@/components/banners/Hero";
import { CategoryTiles } from "@/components/catalog/CategoryTiles";
import { ProductRail } from "@/components/catalog/ProductRail";
// The mock catalogue and its hashed prerendered HTML ship together in each build.
export const revalidate = false;
export default async function Home() {
  const [categories, popular, discount, banners] = await Promise.all([
    catalog.getCategories(),
    catalog.getPopular(),
    catalog.getDiscounted(),
    getBanners(),
  ]);
  const delivery = banners.find((b) => b.id === "delivery"),
    finance = banners.find((b) => b.id === "finance");
  return (
    <RouteTransition>
      <div className="home-stack">
        <h1 className="sr-only" data-edge-ok="">
          Интернет-магазин упаковки ПолиАэрПак-Дон
        </h1>
        <Hero banners={banners} />
        <CategoryTiles categories={categories} storefront />
        <ProductRail priority title="Самые популярные" products={popular} />
        {delivery && <PromoBanner banner={delivery} />}
        <ProductRail title="Скидки до 20%" products={discount} />
        {finance && <PromoBanner banner={finance} />}
        {banners
          .filter((b) => b.promoCode)
          .map((b) => (
            <PromoBanner key={b.id} banner={b} />
          ))}
      </div>
    </RouteTransition>
  );
}
