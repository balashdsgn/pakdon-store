"use client";
import { usePathname, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  useSyncExternalStore,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { AnimatePresence, LazyMotion, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { SortControl } from "@/components/ui/SortControl";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Overlay } from "@/components/ui/Overlay";
import { categorySelection, toggleOption } from "@/lib/catalog/filter-grid";
import type { Category } from "@/lib/api/types";
import dynamic from "next/dynamic";
const CategoryFilterForm = dynamic(() => import("./CategoryFilterForm"), {
  ssr: false,
});
import { unpackCards, type CardPayload } from "@/lib/catalog/card-payload";
import { DeferredCard } from "./DeferredCard";
import { ProductCard } from "./ProductCard";
import { ProductRail } from "./ProductRail";
const sorts = [
  { value: "popular", label: "Популярные" },
  { value: "price_asc", label: "Сначала дешевле", direction: "asc" },
  { value: "price_desc", label: "Сначала дороже", direction: "desc" },
  { value: "size", label: "По размеру" },
] as const;
let enableGridMotion: () => void;
const gridInteraction = new Promise<void>((ready) => {
  enableGridMotion = ready;
});
const loadGridMotion = () =>
  gridInteraction
    .then(() => import("./grid-motion"))
    .then((module) => module.gridMotion);
// Only the mounted category owns the options and selected values. The persistent
// sidebar is a second view of those same controls, including history navigation.
function subscribeSidebar(notify: () => void) {
  const desktop = matchMedia("(min-width: 75em)");
  desktop.addEventListener("change", notify);
  return () => desktop.removeEventListener("change", notify);
}
export function CategoryResults({
  category,
  payload,
  count: initialCount,
}: {
  category: Pick<Category, "filters" | "slug">;
  payload: CardPayload;
  count: number;
}) {
  const categoryPath = "/catalog/" + category.slug;
  const pathname = usePathname();
  const router = useRouter();
  const all = useMemo(() => unpackCards(payload), [payload]);
  const initial = useMemo(
    () => all.slice(0, initialCount),
    [all, initialCount],
  );
  const popular = useMemo(() => all.slice(initialCount), [all, initialCount]);
  const [allMounted, setAllMounted] = useState(false);
  const [query, setQuery] = useState(""),
    [draft, setDraft] = useState(""),
    [open, setOpen] = useState(false),
    [pending, start] = useTransition();
  const top = useRef<HTMLDivElement>(null),
    reduced = useReducedMotion();
  useEffect(() => {
    if (pathname !== categoryPath) return;
    const read = () => {
      if (location.pathname === categoryPath)
        setQuery(location.search.slice(1));
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [categoryPath, pathname]);
  const params = new URLSearchParams(query),
    items = categorySelection(initial, category, params);
  async function apply(next: URLSearchParams) {
    enableGridMotion();
    await loadGridMotion();
    next.delete("page");
    next.delete("limit");
    const s = next.toString();
    setOpen(false);
    if (s === query) return;
    const href = categoryPath + (s ? "?" + s : "");
    // A product can be open over this grid. Its URL describes the variant.
    if (location.pathname !== categoryPath) {
      router.push(href);
      return;
    }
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

  const applied = [...params].filter(
      ([key]) => key !== "sort" && key !== "page" && key !== "limit",
    ),
    base = category.filters[0];
  const sidebar = useSyncExternalStore(
    subscribeSidebar,
    () =>
      matchMedia("(min-width: 75em)").matches
        ? document.getElementById("nav-filters-" + category.slug)
        : null,
    () => null,
  );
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
      {sidebar &&
        base &&
        createPortal(
          <div role="group" aria-label={base.label}>
            {base.values.map((o) => (
              <button
                type="button"
                key={o.value}
                aria-label={base.label + " · " + o.label}
                aria-pressed={params.getAll(base.code).includes(o.value)}
                onClick={() => apply(toggleOption(params, base.code, o.value))}
              >
                {o.label}
              </button>
            ))}
          </div>,
          sidebar,
        )}
      <div
        className="filters-row bleed-scroll"
        data-edge-ok=""
        onPointerEnter={enableGridMotion}
        onPointerDown={enableGridMotion}
        onFocusCapture={enableGridMotion}
      >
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
            setAllMounted(true);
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
        {allMounted && (
          <CategoryFilterForm
            initial={initial}
            category={category}
            draft={draft}
            setDraft={setDraft}
            apply={apply}
          />
        )}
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
                {allMounted || i < 8 ? (
                  <ProductCard item={item} priority={i < 2} />
                ) : (
                  <DeferredCard item={item} />
                )}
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
