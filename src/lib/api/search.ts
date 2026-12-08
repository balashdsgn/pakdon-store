import { z } from "zod";
import { catalog } from "./catalog";
import { content } from "@/lib/content";
import { money } from "@/lib/money";
import type { Suggestion } from "@/components/layout/SearchBox";
export const searchInput = z.string().trim().min(2).max(120);
const norm = (s: string) => s.toLocaleLowerCase("ru").replace(/ё/g, "е");
export async function searchShop(q: string) {
  const [products, categories, articles] = await Promise.all([
    catalog.getProducts({ q, pageSize: 120 }),
    catalog.getCategories(),
    content.getArticles(),
  ]);
  const needle = norm(q);
  return {
    products: products.items,
    categories: categories.filter((c) => norm(c.name).includes(needle)),
    articles: articles.filter((a) =>
      norm(a.title + " " + a.excerpt + " " + a.category).includes(needle),
    ),
    company: "реквизиты".includes(needle) || needle.includes("реквизит"),
  };
}
export async function suggestions(q: string): Promise<Suggestion[]> {
  const result = await searchShop(q);
  return [
    ...(result.company
      ? [
          {
            group: "Контакты" as const,
            label: "Реквизиты компании",
            href: "#company",
          },
        ]
      : []),
    ...result.products
      .slice(0, 4)
      .map((p) => ({
        group: "Товары" as const,
        label: p.name,
        href: p.href,
        image: p.images[0]?.src,
        note: money(p.pricePerUnit),
      })),
    ...result.categories
      .slice(0, 3)
      .map((c) => ({
        group: "Категории" as const,
        label: c.name,
        href: "/catalog/" + c.slug,
      })),
    ...result.articles
      .slice(0, 3)
      .map((a) => ({
        group: "Статьи" as const,
        label: a.title,
        href: "/articles/" + a.slug,
      })),
  ];
}
