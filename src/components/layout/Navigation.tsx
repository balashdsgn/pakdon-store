"use client";
import { isPageAvailable } from "@/lib/page-availability";
import Link from "@/components/ui/StoreLink";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  Fragment,
  type CSSProperties,
} from "react";
import { Icon } from "@/components/ui/Icon";
import { useDialog } from "@/components/ui/state";
import type { Category, Contacts } from "@/lib/api/types";
export function Navigation({
  categories,
  contacts,
  onChoose,
}: {
  categories: Pick<Category, "slug" | "name" | "productCount">[];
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
  // Keep the desktop panel pinned, but give the full-width footer its space.
  useEffect(() => {
    const side = nav.current?.closest<HTMLElement>(".side");
    const grid = side?.parentElement;
    const footer = grid?.nextElementSibling;
    if (!side || !grid || !footer?.matches(".footer")) return;
    const update = () => {
      const top = footer.getBoundingClientRect().top;
      side.style.setProperty("--footer-top", top + "px");
    };
    const resize = new ResizeObserver(update);
    const stop = () => {
      resize.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      side.style.removeProperty("--footer-top");
    };
    const observer = new IntersectionObserver((entries) => {
      // A resize and a scroll can queue both an exit and a re-entry in one frame.
      if (!entries.at(-1)?.isIntersecting) return stop();
      update();
      resize.observe(grid);
      window.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
    });
    observer.observe(footer);
    return () => {
      observer.disconnect();
      stop();
    };
  }, []);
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
  const target =
    pending && (onChoose || pending.from === path) ? pending.to : path;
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
    if (!pending || onChoose) return;
    const timer = setTimeout(() => setPending(null), 4000);
    return () => clearTimeout(timer);
  }, [pending, onChoose]);
  function choose(href: string) {
    setPending({ from: path, to: href });
    onChoose?.(href);
  }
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
        transitionTypes={onChoose ? ["menu-navigation"] : undefined}
        onNavigate={() => choose(href)}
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
  const dividerOrder = visible.length + 1; // The catalog title opens first.
  return (
    <nav
      ref={nav}
      className="nav-card"
      aria-label="Каталог и разделы"
      style={{ "--menu-last-row": dividerOrder + 5 } as CSSProperties}
    >
      <Link
        href="/catalog"
        className="nav-title"
        transitionTypes={onChoose ? ["menu-navigation"] : undefined}
        onNavigate={() => choose("/catalog")}
      >
        Каталог продукции
      </Link>
      <div>
        {visible.map((c, i) => (
          <Fragment key={c.slug}>
            {link("/catalog/" + c.slug, c.name, c.slug, i + 1, c.productCount)}
            {!onChoose && (
              <div id={"nav-filters-" + c.slug} className="nav-filters" />
            )}
          </Fragment>
        ))}
      </div>
      <hr style={{ "--i": dividerOrder } as CSSProperties} />
      <div>
        {link(
          "/calculator",
          "Калькулятор пакетов",
          "calculator",
          dividerOrder + 1,
        )}
        {link("/wholesale", "Оптовый каталог", "wholesale", dividerOrder + 2)}
        {link("/articles", "Полезные статьи", "articles", dividerOrder + 3)}
        {link("/about", "О компании", "info", dividerOrder + 4)}
      </div>
      <div
        className="nav-phones"
        style={{ "--i": dividerOrder + 5 } as CSSProperties}
      >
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
