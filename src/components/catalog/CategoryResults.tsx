"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, LazyMotion, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { SortControl } from "@/components/ui/SortControl";
import { Button, Checkbox, Field, Icon, Overlay } from "@/components/ui";
import {
  categorySelection,
  filterValue,
  toggleOption,
} from "@/lib/catalog/filter-grid";
import type { Category, Paginated, ProductListItem } from "@/lib/api/types";
import { plural } from "@/lib/money";
import { ProductCard } from "./ProductCard";
import { ProductRail } from "./ProductRail";
const sorts = [
  { value: "popular", label: "Популярные" },
  { value: "price_asc", label: "Сначала дешевле", direction: "asc" },
  { value: "price_desc", label: "Сначала дороже", direction: "desc" },
  { value: "size", label: "По размеру" },
] as const;
const loadGridMotion = () =>
  import("./grid-motion").then((module) => module.gridMotion);
export function CategoryResults({
  category,
  initial,
  popular,
}: {
  category: Category;
  initial: Paginated<ProductListItem>;
  popular: ProductListItem[];
}) {
  const [query, setQuery] = useState(""),
    [draft, setDraft] = useState(""),
    [open, setOpen] = useState(false),
    [pending, start] = useTransition();
  const top = useRef<HTMLDivElement>(null),
    reduced = useReducedMotion();
  useEffect(() => {
    const read = () => setQuery(location.search.slice(1));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const params = new URLSearchParams(query),
    proposed = new URLSearchParams(draft),
    items = categorySelection(initial.items, category, params),
    count = categorySelection(initial.items, category, proposed).length;
  function apply(next: URLSearchParams) {
    next.delete("page");
    next.delete("limit");
    const s = next.toString();
    setOpen(false);
    if (s === query) return;
    const href = location.pathname + (s ? "?" + s : "");
    history.pushState(null, "", href);
    start(() => setQuery(s));
    if (top.current && top.current.getBoundingClientRect().top < 0)
      requestAnimationFrame(() =>
        top.current?.scrollIntoView({
          block: "start",
          behavior: reduced ? "instant" : "smooth",
        }),
      );
  }
  function change(key: string, v: string) {
    const p = new URLSearchParams(draft);
    if (v) p.set(key, v);
    else p.delete(key);
    setDraft(p.toString());
  }
  const applied = [...params].filter(
      ([key]) => key !== "sort" && key !== "page" && key !== "limit",
    ),
    base = category.filters[0];
  const chipRow = useRef<HTMLDivElement>(null);
  const lastApplied = useRef(0);
  useEffect(() => {
    const row = chipRow.current;
    if (row && applied.length > lastApplied.current)
      row.scrollTo({
        left: row.scrollWidth,
        behavior: reduced ? "instant" : "smooth",
      });
    lastApplied.current = applied.length;
  }, [applied.length, reduced]);
  return (
    <div ref={top} className="category-results">
      <div className="filters-row bleed-scroll" data-edge-ok="">
        <SortControl
          value={params.get("sort") || "popular"}
          options={sorts}
          defaultValue="popular"
          onChange={(value) => {
            const next = new URLSearchParams(query);
            if (value === "popular") next.delete("sort");
            else next.set("sort", value);
            apply(next);
          }}
        />
        <button
          type="button"
          className="filter-tool"
          aria-label={
            applied.length ? `Фильтры: выбрано ${applied.length}` : "Фильтры"
          }
          data-active={applied.length > 0}
          onClick={() => {
            setDraft(query);
            setOpen(true);
          }}
        >
          <Icon name="filter" />
        </button>
        {base?.values.map((o) => (
          <button
            className={
              "filter-chip" +
              (params.getAll(base.code).includes(o.value) ? " active" : "")
            }
            key={o.value}
            aria-pressed={params.getAll(base.code).includes(o.value)}
            onClick={() => apply(toggleOption(params, base.code, o.value))}
          >
            {o.label}
          </button>
        ))}
      </div>
      <Overlay open={open} onClose={() => setOpen(false)} title="Фильтры">
        <form
          className="filter-form stack"
          onSubmit={(e) => {
            e.preventDefault();
            apply(proposed);
          }}
        >
          {category.filters.map((f) => {
            const possible = new Set(
              categorySelection(initial.items, category, proposed, f.code).map(
                (i) => filterValue(i, f.code),
              ),
            );
            return (
              <fieldset key={f.code}>
                <legend>{f.label}</legend>
                <div className="row">
                  {f.values.map((o) => {
                    const picked = proposed.getAll(f.code).includes(o.value),
                      unavailable = !picked && !possible.has(o.value);
                    return (
                      <button
                        key={o.value}
                        type="button"
                        className={"chip" + (picked ? " selected" : "")}
                        aria-pressed={picked}
                        disabled={unavailable}
                        title={
                          unavailable
                            ? "Нет товаров с этим сочетанием"
                            : undefined
                        }
                        onClick={() =>
                          setDraft(
                            toggleOption(proposed, f.code, o.value).toString(),
                          )
                        }
                      >
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
          <fieldset>
            <legend>Цена</legend>
            <div className="two-fields">
              {[
                ["minPrice", "Цена от, ₽"],
                ["maxPrice", "Цена до, ₽"],
              ].map(([key, label]) => (
                <Field
                  key={key}
                  label={label!}
                  type="number"
                  step=".01"
                  min="0"
                  inputMode="decimal"
                  value={proposed.get(key!) ?? ""}
                  onChange={(e) => change(key!, e.target.value)}
                />
              ))}
            </div>
          </fieldset>
          <Checkbox
            label="Только в наличии"
            checked={proposed.get("stock") === "1"}
            onCheckedChange={(v) => change("stock", v ? "1" : "")}
          />
          <div className="filter-actions">
            <Button type="submit">
              Показать{" "}
              <span aria-live="polite" className="filter-count">
                <span key={count} className="filter-count-value">
                  {count}
                </span>
              </span>{" "}
              {plural(count, ["товар", "товара", "товаров"])}
            </Button>
            <Button tone="secondary" onClick={() => setDraft("")}>
              Сбросить
            </Button>
          </div>
        </form>
      </Overlay>
      {applied.length > 0 && (
        <div ref={chipRow} className="applied-filters bleed-scroll">
          {applied.map(([key, v]) => {
            const axis = category.filters.find((x) => x.code === key);
            const text = axis
              ? (axis.values.find((o) => o.value === v)?.label ?? v)
              : key === "stock"
                ? "В наличии"
                : (key === "minPrice" ? "От " : "До ") + v + " ₽";
            return (
              <button
                key={key + v}
                className="chip"
                onClick={() => {
                  const p = new URLSearchParams(query);
                  p.delete(key, v);
                  apply(p);
                }}
              >
                {text}
                <Icon name="close" size={16} />
              </button>
            );
          })}
        </div>
      )}
      <h2 className="sr-only">Товары категории</h2>
      <LazyMotion features={loadGridMotion}>
        <m.div
          layout={!reduced}
          className="product-grid catalog-grid"
          aria-busy={pending}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {items.map((item, i) => (
              <m.div
                key={item.variantId}
                layout={!reduced}
                initial={{
                  opacity: reduced ? 1 : 0,
                  scale: reduced ? 1 : 0.96,
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  transition: {
                    duration: reduced ? 0 : 0.18,
                    delay: reduced ? 0 : Math.min(i * 0.02, 0.24),
                  },
                }}
                exit={{
                  opacity: 0,
                  scale: reduced ? 1 : 0.96,
                  transition: { duration: reduced ? 0 : 0.18 },
                }}
                transition={{
                  layout: { type: "spring", stiffness: 400, damping: 38 },
                }}
              >
                <ProductCard item={item} priority={i < 2} />
              </m.div>
            ))}
          </AnimatePresence>
        </m.div>
      </LazyMotion>
      {!items.length && (
        <div className="surface empty-state">
          <h2>Нет товаров с такими фильтрами</h2>
          <Button tone="secondary" onClick={() => apply(new URLSearchParams())}>
            Сбросить фильтры
          </Button>
        </div>
      )}
      {!items.length && popular.length > 0 && (
        <ProductRail title="Самые популярные" products={popular} />
      )}
    </div>
  );
}
