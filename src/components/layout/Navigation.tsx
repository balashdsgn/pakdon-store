"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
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
    nav = useRef<HTMLElement>(null),
    previousLink = useRef<HTMLElement | null>(null),
    { productCategory } = useDialog();
  const [pending, setPending] = useState<{ from: string; to: string } | null>(
    null,
  );
  const target = pending?.from === path ? pending.to : path;
  useLayoutEffect(() => {
    const current = nav.current?.querySelector<HTMLElement>(".nav-item.active");
    const previous = previousLink.current;
    previousLink.current = current ?? null;
    if (
      !current ||
      !previous?.isConnected ||
      current === previous ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const dy =
      previous.getBoundingClientRect().top -
      current.getBoundingClientRect().top;
    const animation = current
      .querySelector(".nav-pill")
      ?.animate(
        [
          { transform: "translateY(" + dy + "px)" },
          { transform: "translateY(0)" },
        ],
        { duration: 280, easing: "cubic-bezier(.22,1,.36,1)" },
      );
    return () => animation?.cancel();
  }, [target, productCategory]);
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
        {current && <i aria-hidden="true" className="nav-pill" />}
        <Icon name={icon} size={20} />
        <span>{label}</span>
        {count !== undefined && <small>{count}</small>}
      </Link>
    );
  }
  const visible = categories.filter((c) => c.productCount > 0);
  return (
    <nav ref={nav} className="nav-card" aria-label="Каталог и разделы">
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
        {link("/wholesale", "Оптовый каталог", "wholesale", visible.length + 1)}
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
  );
}
