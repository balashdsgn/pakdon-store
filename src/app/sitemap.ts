import { isPageAvailable } from "@/lib/page-availability";
import type { MetadataRoute } from "next";
import { catalog } from "@/lib/api/catalog";
import { content } from "@/lib/content";
import { siteUrl } from "@/lib/seo/metadata";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products, articles] = await Promise.all([
    catalog.getCategories(),
    catalog.getAllProducts(),
    content.getArticles(),
  ]);
  return [
    "/",
    "/catalog",
    "/calculator",
    "/articles",
    "/wholesale",
    "/about",
    "/privacy",
    "/personal-data",
    "/offer",
    ...categories.map((c) => "/catalog/" + c.slug),
    ...products.map((p) => "/product/" + p.slug),
    ...articles.map((a) => "/articles/" + a.slug),
  ]
    .filter(isPageAvailable)
    .map((path) => ({ url: new URL(path, siteUrl).href }));
}
