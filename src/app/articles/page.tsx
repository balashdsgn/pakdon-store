import { RouteTransition } from "@/components/layout/RouteTransition";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ArticleFilters } from "@/components/editorial/ArticleFilters";
import { catalog } from "@/lib/api/catalog";
import { content } from "@/lib/content";
import { editorialMetadata } from "@/lib/content/metadata";

export const metadata = editorialMetadata(
  "Полезные статьи об упаковке",
  "Как выбрать пакет, сравнить материалы и рассчитать расход плёнки для отправки и переезда.",
  "/articles",
  "/images/editorial/bag-size.webp",
);

export default async function ArticlesPage() {
  const [articles, categories] = await Promise.all([
    content.getArticles(),
    catalog.getCategories(),
  ]);
  const used = new Set(articles.map((item) => item.catalogCategory));
  return (
    <RouteTransition menuPath="/articles">
      <div className="ed-page">
        <Breadcrumbs
          items={[{ label: "Главная", href: "/" }, { label: "Статьи" }]}
        />
        <h1 className="ed-sr">Полезные статьи</h1>
        <ArticleFilters
          articles={articles}
          categories={categories
            .filter((item) => used.has(item.slug))
            .map(({ slug, name }) => ({ slug, name }))}
        />
      </div>
    </RouteTransition>
  );
}
