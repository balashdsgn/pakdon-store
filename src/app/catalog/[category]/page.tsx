import { RouteTransition } from "@/components/layout/RouteTransition";
import { notFound } from "next/navigation";
import { catalog } from "@/lib/api/catalog";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { LeadButton } from "@/components/ui/state";
import { CategoryCalculator } from "@/components/calculator/CategoryCalculator";
import { packCards } from "@/lib/catalog/card-payload";
import { CategoryResults } from "@/components/catalog/CategoryResults";
import { CategoryHero } from "@/components/catalog/CategoryHero";
import { pageMeta } from "@/lib/seo/metadata";
type Props = { params: Promise<{ category: string }> };
// The mock catalogue and its hashed prerendered HTML ship together in each build.
export const revalidate = false;
export async function generateStaticParams() {
  return (await catalog.getCategories()).map((c) => ({ category: c.slug }));
}
export async function generateMetadata({ params }: Props) {
  const c = await catalog.getCategory((await params).category);
  return c
    ? pageMeta(
        c.name,
        "Размеры, фасовки и цены. " + c.name,
        "/catalog/" + c.slug,
        c.hero.image,
      )
    : { title: "Категория" };
}
export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const [c, page, popular] = await Promise.all([
    catalog.getCategory(category),
    catalog.getProducts({ category }),
    catalog.getPopular(),
  ]);
  if (!c) notFound();
  return (
    <RouteTransition menuPath={`/catalog/${category}`}>
      <div className="category-page">
        <Breadcrumbs
          items={[{ label: "Каталог", href: "/catalog" }, { label: c.name }]}
        />
        <CategoryHero category={c} />
        {c.productCount ? (
          <CategoryResults
            key={category}
            category={{ slug: c.slug, filters: c.filters }}
            payload={packCards([...page.items, ...popular])}
            count={page.items.length}
          />
        ) : (
          <div className="surface empty-state">
            <h2>Скоро в каталоге</h2>
            <p>
              Оставьте контакт, чтобы узнать о поступлении или обсудить размер
              упаковки.
            </p>
            <LeadButton title="Узнать о поступлении">
              Узнать о поступлении
            </LeadButton>
          </div>
        )}
        {category === "paket-vpp" && <CategoryCalculator />}
      </div>
    </RouteTransition>
  );
}
