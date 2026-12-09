import "@/styles/editorial.css";
import { ArticleCard } from "@/components/editorial/ArticleCard";
import { RouteTransition } from "@/components/layout/RouteTransition";
import Link from "@/components/ui/StoreLink";
import { catalog } from "@/lib/api/catalog";
import { searchInput, searchShop } from "@/lib/api/search";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Icon } from "@/components/ui/Icon";
import { LeadButton } from "@/components/ui/state";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ProductRail } from "@/components/catalog/ProductRail";
import { pageMeta } from "@/lib/seo/metadata";
import { SearchBox } from "@/components/layout/SearchBox";
export const metadata = pageMeta(
  "Поиск товаров и статей",
  "Найдите упаковку по названию, размеру или артикулу.",
  "/search",
);
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const raw = (await searchParams).q;
  const q = typeof raw === "string" ? raw.trim().slice(0, 120) : "";
  const result = searchInput.safeParse(q).success ? await searchShop(q) : null;
  const found =
    result &&
    (result.products.length ||
      result.categories.length ||
      result.articles.length ||
      result.company);
  return (
    <RouteTransition>
      <>
        <Breadcrumbs items={[{ label: "Поиск" }]} />
        <div className="home-stack">
          <h1>{q ? "Поиск по запросу «" + q + "»" : "Поиск по магазину"}</h1>
          {found && result ? (
            <>
              {result.company && (
                <LeadButton title="Реквизиты компании" kind="company">
                  Реквизиты компании
                </LeadButton>
              )}
              {result.categories.length > 0 && (
                <div className="row">
                  {result.categories.map((c) => (
                    <Link
                      className="chip"
                      key={c.slug}
                      href={"/catalog/" + c.slug}
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
              {result.products.length > 0 && (
                <section className="stack">
                  <h2>Товары</h2>
                  <div className="product-grid">
                    {result.products.map((p) => (
                      <ProductCard item={p} key={p.variantId} />
                    ))}
                  </div>
                </section>
              )}
              {result.articles.length > 0 && (
                <section className="stack">
                  <h2>Статьи</h2>
                  <div className="ed-grid">
                    {result.articles.map((article) => (
                      <ArticleCard key={article.slug} article={article} />
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            <>
              <section className="surface empty-state">
                <span className="icon-halo">
                  <Icon name="search" />
                </span>
                <h2>
                  {q
                    ? "По запросу «" + q + "» ничего не нашлось"
                    : "Что вы ищете?"}
                </h2>
                <p>
                  {q
                    ? "Проверьте раскладку или попробуйте название материала."
                    : "Введите название, размер или артикул."}
                </p>
                <SearchBox landmark="Поиск в результатах" />
                <div className="row">
                  {["Пакет ВПП", "Плёнка", "Скотч"].map((v) => (
                    <Link
                      key={v}
                      className="chip"
                      href={"/search?q=" + encodeURIComponent(v)}
                    >
                      {v}
                    </Link>
                  ))}
                </div>
                <Link className="btn primary" href="/catalog">
                  Перейти в каталог
                </Link>
              </section>
              <ProductRail
                title="Самые популярные"
                products={await catalog.getPopular()}
              />
            </>
          )}
        </div>
      </>
    </RouteTransition>
  );
}
