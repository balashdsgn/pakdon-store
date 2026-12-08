"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Popover } from "radix-ui";
import type { Category, Paginated, ProductListItem } from "@/lib/api/types";
import { Button, Icon, Overlay } from "@/components/ui";
import { useSmallScreen } from "@/components/ui/Overlay";
import { plural } from "@/lib/money";
import { ProductCard } from "./ProductCard";
import { ProductRail } from "./ProductRail";
type Page = Paginated<ProductListItem>;
const sortOptions = [
  ["popular", "Популярные"],
  ["price_asc", "Сначала дешевле"],
  ["price_desc", "Сначала дороже"],
  ["size", "По размеру"],
] as const;
function Control({
  name,
  icon,
  open,
  setOpen,
  children,
}: {
  name: string;
  icon: string;
  open: boolean;
  setOpen: (v: boolean) => void;
  children: ReactNode;
}) {
  const mobile = useSmallScreen(),
    trigger = (
      <button
        type="button"
        className="filter-tool"
        aria-label={name}
        onClick={() => setOpen(!open)}
      >
        <Icon name={icon} />
      </button>
    );
  return mobile ? (
    <>
      {trigger}
      <Overlay open={open} onClose={() => setOpen(false)} title={name}>
        {children}
      </Overlay>
    </>
  ) : (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="filter-pop" align="start" sideOffset={6}>
          <h3>{name}</h3>
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
export function CategoryResults({
  category: c,
  initial,
  popular,
}: {
  category: Category;
  initial: Page;
  popular: ProductListItem[];
}) {
  const [query, setQuery] = useState(""),
    [page, setPage] = useState(initial),
    [draft, setDraft] = useState(""),
    [dialog, setDialog] = useState(""),
    [count, setCount] = useState(initial.total),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const path = "/catalog/" + c.slug,
    endpoint = "/api/catalog/" + c.slug;
  const params = new URLSearchParams(query),
    draftParams = new URLSearchParams(draft);
  function navigate(next: URLSearchParams) {
    const q = next.toString();
    window.history.pushState(null, "", path + (q ? "?" + q : ""));
    setQuery(q);
    setDialog("");
  }
  useEffect(() => {
    const read = () => setQuery(location.search.slice(1));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [c.slug]);
  useEffect(() => {
    if (!query) {
      setPage(initial);
      setError("");
      setBusy(false);
      return;
    }
    const ctrl = new AbortController();
    setBusy(true);
    setError("");
    fetch(endpoint + "?" + query, { signal: ctrl.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((p) => {
        if (!ctrl.signal.aborted) setPage(p);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setError("Не удалось загрузить товары");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setBusy(false);
      });
    return () => ctrl.abort();
  }, [query, initial, endpoint]);
  useEffect(() => {
    if (dialog !== "filters") return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(endpoint + "?" + draft, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((p) => {
          if (p && !ctrl.signal.aborted) setCount(p.total);
        })
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [draft, dialog, endpoint]);
  const update = (q: URLSearchParams, k: string, v: string) => {
    if (v) q.set(k, v);
    else q.delete(k);
    q.delete("page");
    q.delete("limit");
    return q;
  };
  const edit = (k: string, v: string) =>
    setDraft(update(new URLSearchParams(draft), k, v).toString());
  const base = c.filters[0];
  return (
    <div ref={top} className="category-results">
      <div className="filters-row" data-edge-ok="">
        <Control
          name="Сортировка"
          icon="sort"
          open={dialog === "sort"}
          setOpen={(v) => setDialog(v ? "sort" : "")}
        >
          {sortOptions.map(([v, label]) => (
            <button
              type="button"
              className={
                "option " +
                ((params.get("sort") ?? "popular") === v ? "selected" : "")
              }
              key={v}
              onClick={() => navigate(update(params, "sort", v))}
            >
              {label}
            </button>
          ))}
        </Control>
        <Control
          name="Фильтры"
          icon="filter"
          open={dialog === "filters"}
          setOpen={(v) => {
            if (v) {
              setDraft(query);
              setCount(page.total);
            }
            setDialog(v ? "filters" : "");
          }}
        >
          <form
            className="stack filter-form"
            onSubmit={(e) => {
              e.preventDefault();
              navigate(draftParams);
            }}
          >
            {c.filters.map((f) => (
              <label key={f.code} className="field">
                <small>{f.label}</small>
                <select
                  value={draftParams.get(f.code) ?? ""}
                  onChange={(e) => edit(f.code, e.target.value)}
                >
                  <option value="">Любой вариант</option>
                  {f.values.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <div className="two-fields">
              {[
                ["minPrice", "Цена от, ₽"],
                ["maxPrice", "Цена до, ₽"],
              ].map(([key, label]) => (
                <label className="field" key={key}>
                  <small>{label}</small>
                  <input
                    type="number"
                    min="0"
                    step=".01"
                    value={draftParams.get(key!) ?? ""}
                    onChange={(e) => edit(key!, e.target.value)}
                  />
                </label>
              ))}
            </div>
            <label className="check-line">
              <input
                type="checkbox"
                checked={draftParams.get("stock") === "1"}
                onChange={(e) => edit("stock", e.target.checked ? "1" : "")}
              />
              Только в наличии
            </label>
            <Button type="submit">
              Показать {count} {plural(count, ["товар", "товара", "товаров"])}
            </Button>
            <Button
              tone="secondary"
              onClick={() => {
                setDraft("");
                navigate(new URLSearchParams());
              }}
            >
              Сбросить
            </Button>
          </form>
        </Control>
        {base?.values.map((o) => (
          <button
            key={o.value}
            className={
              "filter-chip " +
              (params.get(base.code) === o.value ? "active" : "")
            }
            aria-pressed={params.get(base.code) === o.value}
            onClick={() =>
              navigate(
                update(
                  params,
                  base.code,
                  params.get(base.code) === o.value ? "" : o.value,
                ),
              )
            }
          >
            {o.label}
          </button>
        ))}
      </div>
      {error ? (
        <div className="surface stack" role="alert">
          {error}
          <Button onClick={() => navigate(new URLSearchParams())}>
            Сбросить фильтры
          </Button>
        </div>
      ) : busy ? (
        <div
          aria-label="Загрузка товаров"
          aria-busy="true"
          className="product-grid"
        >
          {Array.from({ length: 6 }, (_, i) => (
            <div className="skeleton skeleton-product" key={i} />
          ))}
        </div>
      ) : !page.items.length ? (
        <>
          <div className="empty-state surface">
            <div className="icon-halo">
              <Icon name="search" />
            </div>
            <h2>Нет товаров с такими фильтрами</h2>
            <p>Попробуйте другой размер или снимите ограничение по цене.</p>
            <Button onClick={() => navigate(new URLSearchParams())}>
              Сбросить фильтры
            </Button>
          </div>
          <ProductRail title="Самые популярные" products={popular} />
        </>
      ) : (
        <div className="product-grid">
          <h2 className="sr-only">Товары категории</h2>
          {page.items.map((i) => (
            <ProductCard item={i} key={i.variantId} />
          ))}
        </div>
      )}
      {!busy && page.total > 12 && (
        <nav aria-label="Страницы каталога" className="pagination">
          {page.items.length < page.total && page.page === 1 && (
            <Button
              tone="secondary"
              onClick={() => {
                params.set("limit", String(page.pageSize + 12));
                params.delete("page");
                navigate(params);
              }}
            >
              Показать ещё
            </Button>
          )}
          <div className="row">
            {Array.from({ length: Math.ceil(page.total / 12) }, (_, i) => {
              const qp = new URLSearchParams(query);
              qp.delete("limit");
              qp.set("page", String(i + 1));
              return (
                <Link
                  key={i}
                  className={"chip " + (page.page === i + 1 ? "selected" : "")}
                  href={path + "?" + qp}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(qp);
                    top.current?.scrollIntoView();
                  }}
                >
                  {i + 1}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
