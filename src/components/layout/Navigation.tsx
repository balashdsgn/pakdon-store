"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState, type CSSProperties } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react";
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
  const path = usePathname(),
    group = useId(),
    reduced = useReducedMotion(),
    { productCategory } = useDialog();
  const [pending, setPending] = useState<{ from: string; to: string } | null>(
    null,
  );
  const target = pending?.from === path ? pending.to : path;
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setPending(null), 4000);
    return () => clearTimeout(timer);
  }, [pending]);
  const active = (href: string) =>
    target === href ||
    target.startsWith(href + "/") ||
    (target.startsWith("/product/") && href === "/catalog/" + productCategory);
  function link(
    href: string,
    label: string,
    icon: string,
    index: number,
    count?: number,
  ) {
    const current = active(href);
    return (
      <Link
        key={href}
        href={href}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          setPending({ from: path, to: href });
          onChoose?.();
        }}
        className={"nav-item" + (current ? " active" : "")}
        style={{ "--i": index } as CSSProperties}
        aria-current={current ? "location" : undefined}
      >
        <AnimatePresence>
          {current && (
            <motion.i
              aria-hidden="true"
              className="nav-pill"
              layoutId="nav-pill"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 520, damping: 42 }
              }
            />
          )}
        </AnimatePresence>
        <Icon name={icon} size={20} />
        <span>{label}</span>
        {count !== undefined && <small>{count}</small>}
      </Link>
    );
  }
  const visible = categories.filter((c) => c.productCount > 0);
  return (
    <LayoutGroup id={group}>
      <nav className="nav-card" aria-label="Каталог и разделы">
        <Link href="/catalog" className="nav-title" onClick={onChoose}>
          Каталог продукции
        </Link>
        <div>
          {visible.map((c, i) =>
            link("/catalog/" + c.slug, c.name, c.slug, i, c.productCount),
          )}
        </div>
        <hr />
        <div>
          {link(
            "/calculator",
            "Калькулятор пакетов",
            "calculator",
            visible.length,
          )}
          {link(
            "/wholesale",
            "Оптовый каталог",
            "wholesale",
            visible.length + 1,
          )}
          {link("/articles", "Полезные статьи", "articles", visible.length + 2)}
          {link("/about", "О компании", "info", visible.length + 3)}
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
    </LayoutGroup>
  );
}
