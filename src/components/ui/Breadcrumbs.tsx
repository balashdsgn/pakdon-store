"use client";
import { useRouter } from "next/navigation";
import {
  navigateBackWithMorph,
  hasProductOrigin,
} from "@/lib/product-navigation";
import Link from "next/link";
import { Icon } from "./Icon";
export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  const router = useRouter();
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
              <Link
                href={it.href}
                transitionTypes={["nav-back"]}
                onClick={(e) => {
                  if (
                    i > 0 &&
                    it.href?.startsWith("/catalog") &&
                    hasProductOrigin() &&
                    !e.metaKey &&
                    !e.ctrlKey &&
                    !e.shiftKey
                  ) {
                    e.preventDefault();
                    navigateBackWithMorph(router, it.href);
                  }
                }}
              >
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
