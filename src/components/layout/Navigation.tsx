"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, useDialog } from "@/components/ui";
import type { Category, Contacts } from "@/lib/api/types";
export function Navigation({
  categories,
  contacts,
  onChoose,
}: {
  categories: Category[];
  contacts: Contacts;
  onChoose?: () => void;
}) {
  const path = usePathname();
  const { productCategory } = useDialog();
  const active = (href: string) =>
    path === href ||
    path.startsWith(href + "/") ||
    (path.startsWith("/product/") && href === "/catalog/" + productCategory);
  const link = (href: string, label: string, icon: string, count?: number) => (
    <Link
      key={href}
      href={href}
      prefetch={false}
      onClick={onChoose}
      className={"nav-item " + (active(href) ? "active" : "")}
      aria-current={
        active(href) ? (path === href ? "page" : "location") : undefined
      }
    >
      <Icon name={icon} size={20} />
      <span>{label}</span>
      {count !== undefined && <small>{count}</small>}
    </Link>
  );
  return (
    <nav className="nav-card" aria-label="Каталог и разделы">
      <Link href="/catalog" className="nav-title" onClick={onChoose}>
        Каталог продукции
      </Link>
      <div>
        {categories
          .filter((c) => c.productCount > 0)
          .map((c) =>
            link("/catalog/" + c.slug, c.name, c.slug, c.productCount),
          )}
      </div>
      <hr />
      <div>
        {link("/calculator", "Калькулятор пакетов", "calculator")}
        {link("/wholesale", "Оптовый каталог", "wholesale")}
        {link("/articles", "Полезные статьи", "articles")}
      </div>
      <div className="nav-phones">
        {contacts.factories.map((f) => (
          <div key={f.id}>
            <small>Завод {f.city}</small>
            <a href={"tel:+" + f.phone.replace(/\D/g, "")}>{f.phone}</a>
          </div>
        ))}
      </div>
    </nav>
  );
}
