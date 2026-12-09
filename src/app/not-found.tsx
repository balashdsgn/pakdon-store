import Link from "@/components/ui/StoreLink";
import { catalog } from "@/lib/api/catalog";
import { CategoryTiles } from "@/components/catalog/CategoryTiles";
import { SearchBox } from "@/components/layout/SearchBox";
export const metadata = { title: "Страница не найдена" };
export default async function NotFound() {
  return (
    <div className="home-stack">
      <section className="empty-state surface">
        <b className="error-number">404</b>
        <h1>Такой страницы нет</h1>
        <p>
          Возможно, её переместили. Попробуйте поиск или вернитесь в каталог.
        </p>
        <SearchBox landmark="Поиск со страницы ошибки" />
        <div className="action-group">
          <Link className="btn primary" href="/">
            На главную
          </Link>
          <Link className="btn secondary" href="/catalog">
            В каталог
          </Link>
        </div>
      </section>
      <CategoryTiles categories={await catalog.getCategories()} expanded />
    </div>
  );
}
