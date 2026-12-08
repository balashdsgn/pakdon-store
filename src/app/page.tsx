import { RouteTransition } from "@/components/layout/RouteTransition";
import { catalog } from "@/lib/api/catalog";
import { getBanners } from "@/lib/api/site";
import { Hero, PromoBanner } from "@/components/banners/Hero";
import { CategoryTiles } from "@/components/catalog/CategoryTiles";
import { ProductRail } from "@/components/catalog/ProductRail";
import "@/styles/shop.css";
// The mock catalogue and its hashed prerendered HTML ship together in each build.
export const revalidate = false;
export default async function Home() {
  const [categories, popular, discount, banners] = await Promise.all([
    catalog.getCategories(),
    catalog.getPopular(),
    catalog.getDiscounted(),
    getBanners(),
  ]);
  return (
    <RouteTransition>
      <div className="home-stack">
        <h1 className="sr-only" data-edge-ok="">
          Интернет-магазин упаковки ПолиАэрПак-Дон
        </h1>
        <Hero banners={banners} />
        <CategoryTiles categories={categories} />
        <ProductRail priority title="Самые популярные" products={popular} />
        {banners[1] && <PromoBanner banner={banners[1]} />}
        <ProductRail title="Скидки до 20%" products={discount} />
        {banners[0] && <PromoBanner banner={banners[0]} />}
      </div>
    </RouteTransition>
  );
}
