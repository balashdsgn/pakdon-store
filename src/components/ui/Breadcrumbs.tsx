import Link from "@/components/ui/StoreLink";
import { Icon } from "./Icon";
export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav aria-label="Хлебные крошки" className="crumbs">
      <ol>
        {[
          { label: "Главная", href: "/" },
          ...items.filter((i) => i.href !== "/"),
        ].map((it, i) => (
          <li key={it.label}>
            {i > 0 && <Icon name="chevron" size={16} />}{" "}
            {it.href ? (
              <Link href={it.href} transitionTypes={["nav-back"]}>
                {it.label}
              </Link>
            ) : (
              <span aria-current="page">{it.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
