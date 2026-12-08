import { RouteTransition } from "@/components/layout/RouteTransition";
import { cache } from "react";
import { selectVariant } from "@/lib/catalog/variant";
import { notFound } from "next/navigation";
import { catalog } from "@/lib/api/catalog";
import { ProductView } from "@/components/product/ProductView";
import { ProductRail } from "@/components/catalog/ProductRail";
import { pageMeta, siteUrl } from "@/lib/seo/metadata";
import { JsonLd } from "@/lib/seo/JsonLd";
import "@/styles/product.css";
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const productBySlug = cache((slug: string) => catalog.getProduct(slug));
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
export default async function ProductPage({ params, searchParams }: Props) {
  const p = await productBySlug((await params).slug);
  if (!p) notFound();
  const [related, c, query] = await Promise.all([
    catalog.getProducts({ category: p.categoryId, pageSize: 8 }),
    catalog.getCategory(p.categoryId),
    searchParams,
  ]);
  const initial = selectVariant(
    p,
    new URLSearchParams(
      Object.entries(query).flatMap(([k, v]) =>
        v === undefined ? [] : [[k, Array.isArray(v) ? (v[0] ?? "") : v]],
      ),
    ),
  );
  return (
    <RouteTransition>
      <div className="home-stack">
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
        <ProductView
          key={initial.id}
          product={p}
          initialVariantId={initial.id}
        />
        <ProductRail title="С этим товаром покупают" products={related.items} />
      </div>
    </RouteTransition>
  );
}
