import { RouteTransition } from "@/components/layout/RouteTransition";
import { catalog } from "@/lib/api/catalog";
import { ProductContent } from "@/components/product/ProductContent";
import {
  getProductScreen,
  productBySlug,
  type ProductRouteProps as Props,
} from "@/lib/catalog/product-screen";
import { pageMeta, siteUrl } from "@/lib/seo/metadata";
import { JsonLd } from "@/lib/seo/JsonLd";
import "@/styles/product.css";
export async function generateMetadata({ params }: Props) {
  const p = await productBySlug((await params).slug);
  return p
    ? pageMeta(
        p.seo.title,
        p.seo.description,
        "/product/" + p.slug,
        p.images[0]?.src,
      )
    : { title: "Товар не найден" };
}
export default async function ProductPage(props: Props) {
  const data = await getProductScreen(props);
  const p = data.product,
    c = await catalog.getCategory(p.categoryId);
  return (
    <RouteTransition>
      <div className="canonical-product">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.name,
            sku: p.article,
            description: p.description,
            image: p.images.map((i) => new URL(i.src, siteUrl).href),
            offers: p.variants.map((v) => ({
              "@type": "Offer",
              price: v.pricePerUnit,
              priceCurrency: "RUB",
              availability:
                "https://schema.org/" +
                (v.available ? "InStock" : "OutOfStock"),
              url: new URL(
                "/product/" + p.slug + "?v=" + encodeURIComponent(v.id),
                siteUrl,
              ).href,
            })),
          }}
        />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              ["Главная", "/"],
              [c?.name, "/catalog/" + p.categoryId],
              [p.name, "/product/" + p.slug],
            ].map(([name, url], i) => ({
              "@type": "ListItem",
              position: i + 1,
              name,
              item: new URL(url!, siteUrl).href,
            })),
          }}
        />
        <ProductContent data={data} />
      </div>
    </RouteTransition>
  );
}
