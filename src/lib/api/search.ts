import { z } from "zod";
import { catalog } from "./catalog";
import { content } from "@/lib/content";
import { formatPack, formatPriceUnit } from "@/lib/format/pack";
import type { Suggestion } from "@/components/layout/SearchBox";
export const searchInput = z.string().trim().min(2).max(120);
const norm = (s: string) =>
  s
    .toLocaleLowerCase("ru")
    .replace(/ё/g, "е")
    .replace(/\u00a0/g, " ");
const en = "qwertyuiop[]asdfghjkl;'zxcvbnm,.",
  ru = "йцукенгшщзхъфывапролджэячсмитьбю";
function corrected(q: string) {
  return /^[a-z\s]+$/i.test(q)
    ? Array.from(q.toLowerCase(), (c) => ru[en.indexOf(c)] ?? c).join("")
    : q;
}
export async function searchShop(
  q: string,
  retry = true,
): Promise<{
  products: import("./types").ProductListItem[];
  categories: import("./types").Category[];
  articles: import("@/lib/content/types").ArticleListItem[];
  company: boolean;
}> {
  const [products, categories, articles] = await Promise.all([
    catalog.getProducts({ q, pageSize: 120 }),
    catalog.getCategories(),
    content.getArticles(),
  ]);
  const needle = norm(q);
  const result = {
    products: products.items,
    categories: categories.filter((c) => norm(c.name).includes(needle)),
    articles: articles.filter((a) =>
      norm(a.title + " " + a.excerpt + " " + a.category).includes(needle),
    ),
    company: "реквизиты".includes(needle) || needle.includes("реквизит"),
  };
  if (
    retry &&
    !result.products.length &&
    !result.categories.length &&
    !result.articles.length &&
    !result.company &&
    corrected(q) !== q
  )
    return searchShop(corrected(q), false);
  return result;
}
export async function suggestions(
  q: string,
): Promise<{ items: Suggestion[]; total: number }> {
  const result = await searchShop(q);
  const items = [
    ...(result.company
      ? [
          {
            group: "Контакты" as const,
            label: "Реквизиты компании",
            href: "#company",
          },
        ]
      : []),
    ...result.products.slice(0, 20).map((p) => ({
      group: "Товары" as const,
      label: p.name,
      href: p.href,
      image: p.images[0]?.src,
      price: p.pricePerUnit,
      oldPrice: p.oldPricePerUnit,
      unit: formatPriceUnit(p.unit),
      pack: formatPack(p),
    })),
    ...result.categories.slice(0, 3).map((c) => ({
      group: "Категории" as const,
      label: c.name,
      href: "/catalog/" + c.slug,
    })),
    ...result.articles.slice(0, 3).map((a) => ({
      group: "Статьи" as const,
      label: a.title,
      href: "/articles/" + a.slug,
    })),
  ];
  return {
    items,
    total:
      result.products.length +
      result.categories.length +
      result.articles.length +
      Number(result.company),
  };
}
