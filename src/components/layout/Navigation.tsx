"use client";
import { isPageAvailable } from "@/lib/page-availability";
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
  onChoose?: (href: string) => void;
}) {
  const path = usePathname(),
    nav = useRef<HTMLElement>(null),
    previousLink = useRef<HTMLElement | null>(null),
    { productCategory } = useDialog();
  const [pending, setPending] = useState<{ from: string; to: string } | null>(
    null,
  );
  const [copied, setCopied] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    [],
  );
  async function copyNumber(number: string) {
    try {
      await navigator.clipboard.writeText(number);
    } catch {
      return;
    }
    setCopied(number);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(null), 1500);
  }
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
    const order = { "--i": index } as CSSProperties;
    if (!isPageAvailable(href)) {
      return (
        <span
          key={href}
          role="link"
          aria-disabled="true"
          className="nav-item"
          style={order}
        >
          <Icon name={icon} size={20} />
          <span>{label}</span>
        </span>
      );
    }
    const current = active(href);
    return (
      <Link
        key={href}
        href={href}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          setPending({ from: path, to: href });
          onChoose?.(href);
        }}
        className={"nav-item" + (current ? " active" : "")}
        style={order}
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
      <Link
        href="/catalog"
        className="nav-title"
        onClick={() => onChoose?.("/catalog")}
      >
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
            <small aria-live="polite">
              {copied === f.phone ? "Скопировано" : "Завод " + f.city}
            </small>
            <a className="nav-call" href={"tel:+" + f.phone.replace(/\D/g, "")}>
              {f.phone}
            </a>
            <button
              type="button"
              className="nav-copy"
              onClick={() => copyNumber(f.phone)}
            >
              {f.phone}
            </button>
          </div>
        ))}
      </div>
    </nav>
  );
}
