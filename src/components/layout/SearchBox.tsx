"use client";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { flushSync } from "react-dom";
import { DeferredDialog, loadDialog } from "@/components/ui/DeferredDialog";
import { canPrefetchOnIntent } from "@/components/ui/StoreLink";
import { useRouter } from "next/navigation";
import { PhotoImage as Image } from "@/components/ui/PhotoImage";
import type { ProductListItem } from "@/lib/api/types";
import { ProductRail } from "@/components/catalog/ProductRail";
import { Price } from "@/components/ui/Price";
import { Icon } from "@/components/ui/Icon";
import { useDialog } from "@/components/ui/state";
import { rememberProductOrigin } from "@/lib/product-navigation";
export type Suggestion = {
  label: string;
  href: string;
  group: "Товары" | "Категории" | "Статьи" | "Контакты";
  image?: string;
  price?: number;
  oldPrice?: number;
  unit?: string;
  pack?: string;
};
import hints from "@/data/mock/search-hints.json";
const examples = [
  "Пакеты ВПП",
  "Стрейч-плёнка",
  "Реквизиты",
  "Курьерские пакеты",
];
const storageKey = "pakdon-search-recent";
function readRecent(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(list)
      ? list.filter((s): s is string => typeof s === "string").slice(0, 5)
      : [];
  } catch {
    return [];
  }
}
function Match({ text, q }: { text: string; q: string }) {
  const query = q.trim(),
    i = text.toLocaleLowerCase("ru").indexOf(query.toLocaleLowerCase("ru"));
  return i < 0 ? (
    text
  ) : (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  );
}
export function SearchBox({
  onNavigate,
  phone,
  onPhones,
  landmark = "Поиск в шапке",
}: {
  onNavigate?: () => void;
  phone?: string;
  onPhones?: () => void;
  landmark?: string;
}) {
  const [q, setQ] = useState(""),
    [focus, setFocus] = useState(false),
    [full, setFull] = useState(false),
    [items, setItems] = useState<Suggestion[]>([]),
    [total, setTotal] = useState(0),
    [index, setIndex] = useState(-1),
    [status, setStatus] = useState<"loading" | "ready" | "error">("ready"),
    [recent, setRecent] = useState<string[]>([]),
    [hint, setHint] = useState(0);
  const local = useRef<HTMLInputElement>(null),
    modal = useRef<HTMLInputElement>(null),
    list = useRef<HTMLDivElement>(null),
    restore = useRef(false),
    id = useId(),
    router = useRouter(),
    { open } = useDialog();
  const [recommended, setRecommended] = useState<ProductListItem[]>([]);
  useEffect(() => {
    if (!full || recommended.length) return;
    const controller = new AbortController();
    fetch("/api/search/popular", { signal: controller.signal })
      .then(async (response) => {
        if (response.ok && !controller.signal.aborted)
          setRecommended(await response.json());
      })
      .catch(() => {});
    return () => controller.abort();
  }, [full, recommended.length]);
  const active = focus || full,
    searching = active && q.trim().length >= 2,
    hasOptions = searching && status === "ready" && items.length > 0;
  useEffect(() => {
    if (index < 0 || !list.current) return;
    const option = document.getElementById(id + index);
    const area = full
      ? list.current.closest(".search-screen-body")
      : list.current;
    if (!option || !area) return;
    const item = option.getBoundingClientRect();
    const viewport = area.getBoundingClientRect();
    if (item.top < viewport.top) area.scrollTop += item.top - viewport.top;
    else if (item.bottom > viewport.bottom)
      area.scrollTop += item.bottom - viewport.bottom;
  }, [full, id, index]);
  useEffect(() => {
    if (active || q || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const tick = setInterval(() => {
      if (!document.hidden) setHint((v) => (v + 1) % hints.length);
    }, 3000);
    return () => clearInterval(tick);
  }, [active, q]);
  useEffect(() => {
    setIndex(-1);
    setItems([]);
    setTotal(0);
    if (!searching) return;
    setStatus("loading");
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          "/api/search?q=" + encodeURIComponent(q.trim()),
          { signal: ctrl.signal },
        );
        if (!res.ok) throw Error();
        const v = await res.json();
        if (!ctrl.signal.aborted) {
          setItems(v.items);
          setTotal(v.total ?? v.items.length);
          setStatus("ready");
        }
      } catch {
        if (!ctrl.signal.aborted) setStatus("error");
      }
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, searching]);
  useEffect(() => {
    if (!full) return;
    const root = document.documentElement,
      vv = window.visualViewport;
    root.dataset.search = "open";
    const measure = () => {
      root.style.setProperty("--vvh", (vv?.height ?? innerHeight) + "px");
      root.style.setProperty("--vv-top", (vv?.offsetTop ?? 0) + "px");
    };
    measure();
    const pop = () => {
      setFull(false);
      setFocus(false);
    };
    window.addEventListener("popstate", pop);
    vv?.addEventListener("resize", measure);
    vv?.addEventListener("scroll", measure);
    return () => {
      delete root.dataset.search;
      root.style.removeProperty("--vvh");
      root.style.removeProperty("--vv-top");
      window.removeEventListener("popstate", pop);
      vv?.removeEventListener("resize", measure);
      vv?.removeEventListener("scroll", measure);
    };
  }, [full]);
  function save(list: string[]) {
    setRecent(list);
    try {
      localStorage.setItem(storageKey, JSON.stringify(list));
    } catch {}
  }
  function activate() {
    if (restore.current) return;
    setFocus(true);
    if (!full && matchMedia("(max-width:767px)").matches) {
      if (local.current?.value && !q) setQ(local.current.value);
      setRecent(readRecent());
      history.pushState(
        { ...history.state, pakdonSearch: id },
        "",
        location.href,
      );
      flushSync(() => setFull(true));
      modal.current?.focus({ preventScroll: true });
    }
  }
  function close() {
    setFull(false);
    setFocus(false);
    if (history.state?.pakdonSearch === id) history.back();
  }
  function go(s?: Suggestion) {
    const value = q.trim();
    if (s || value)
      save(
        [value, ...readRecent().filter((text) => text !== value)]
          .filter(Boolean)
          .slice(0, 5),
      );
    setFocus(false);
    setFull(false);
    onNavigate?.();
    if (s?.href === "#company") {
      if (full && history.state?.pakdonSearch === id) history.back();
      open("company");
      return;
    }
    const href = s?.href ?? "/search?q=" + encodeURIComponent(value);
    if (s) rememberProductOrigin(href);
    if (full && history.state?.pakdonSearch === id) router.replace(href);
    else router.push(href);
  }
  function clear() {
    setQ("");
    setIndex(-1);
    (full ? modal : local).current?.focus();
  }
  function keys(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (q) clear();
      else if (full) close();
      else {
        setFocus(false);
        local.current?.blur();
      }
    }
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && items.length) {
      e.preventDefault();
      setIndex((i) =>
        e.key === "ArrowDown"
          ? (i + 1) % items.length
          : i <= 0
            ? items.length - 1
            : i - 1,
      );
      setFocus(true);
    }
  }
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) go(index >= 0 ? items[index] : undefined);
  };
  function field(overlay: boolean) {
    return (
      <>
        <button type="submit" className="search-submit" aria-label="Найти">
          <Icon name="search" size={20} />
        </button>
        <span className="search-field-wrap">
          <input
            name="q"
            ref={overlay ? modal : local}
            role="combobox"
            aria-label="Поиск по магазину"
            aria-autocomplete="list"
            aria-controls={hasOptions ? id + "-list" : undefined}
            aria-expanded={hasOptions}
            aria-activedescendant={
              hasOptions && index >= 0 ? id + index : undefined
            }
            autoComplete="off"
            enterKeyHint="search"
            value={q}
            placeholder={active ? "Поиск по магазину" : ""}
            onFocus={overlay ? () => setFocus(true) : activate}
            onChange={(e) => {
              setQ(e.target.value);
              setFocus(true);
            }}
            onKeyDown={keys}
          />
          {!q && !active && (
            <span key={hint} className="search-hint" aria-hidden="true">
              {hints[hint]}
            </span>
          )}
        </span>
        {q && (
          <button
            type="button"
            className="search-clear"
            aria-label="Очистить поиск"
            onMouseDown={(e) => e.preventDefault()}
            onClick={clear}
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </>
    );
  }
  function results() {
    return (
      <div
        ref={list}
        className="search-options"
        id={id + "-list"}
        role={hasOptions ? "listbox" : "status"}
        aria-label={hasOptions ? "Подсказки поиска" : undefined}
        aria-busy={status === "loading"}
      >
        {status === "loading" ? (
          <div className="search-loading">
            <span className="sr-only">Идёт поиск</span>
            {Array.from({ length: full ? 3 : 9 }, (_, i) => (
              <i key={i} className="skeleton" aria-hidden="true" />
            ))}
          </div>
        ) : status === "error" ? (
          <p>Поиск временно недоступен. Попробуйте ещё раз.</p>
        ) : items.length === 0 ? (
          <p>
            {full
              ? `По запросу “${q.trim()}” ничего не найдено`
              : "Ничего не найдено"}
          </p>
        ) : (
          items.map((s, i) => (
            <div key={s.href}>
              {items[i - 1]?.group !== s.group && (
                <strong className="suggest-group">{s.group}</strong>
              )}
              <button
                type="button"
                className="result-option"
                role="option"
                aria-selected={index === i}
                id={id + i}
                onMouseDown={(e) => e.preventDefault()}
                onPointerEnter={(e) => {
                  if (
                    e.pointerType === "mouse" &&
                    s.href.startsWith("/product/") &&
                    canPrefetchOnIntent()
                  )
                    router.prefetch(s.href);
                }}
                onTouchStart={() => {
                  if (s.href.startsWith("/product/") && canPrefetchOnIntent())
                    router.prefetch(s.href);
                }}
                onClick={() => go(s)}
              >
                {s.image ? (
                  <Image
                    src={s.image}
                    alt=""
                    width={48}
                    height={48}
                    sizes="3rem"
                  />
                ) : (
                  <Icon
                    name={
                      s.group === "Статьи"
                        ? "articles"
                        : s.group === "Контакты"
                          ? "phone"
                          : "bag"
                    }
                    size={20}
                  />
                )}
                <span>
                  <span className="suggest-title">
                    <Match text={s.label} q={q} />
                  </span>
                  {s.pack && <small>{s.pack}</small>}
                </span>
                {s.price !== undefined && (
                  <Price
                    value={s.price}
                    old={s.oldPrice}
                    unit={s.unit}
                    className="search-price"
                  />
                )}
              </button>
            </div>
          ))
        )}
      </div>
    );
  }
  function popular() {
    return (
      <div className="search-popular">
        <h3>Популярные запросы</h3>
        <div className="row">
          {examples.map((text) => (
            <button
              type="button"
              className="chip"
              key={text}
              onClick={() => {
                setQ(text);
                modal.current?.focus();
              }}
            >
              {text}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <>
      <form
        className="searchbox"
        role="search"
        aria-label={landmark}
        onPointerDownCapture={() => {
          void loadDialog();
        }}
        onFocusCapture={() => {
          void loadDialog();
        }}
        aria-hidden={full || undefined}
        onSubmit={submit}
        onBlur={(e) => {
          if (!full && !e.currentTarget.contains(e.relatedTarget))
            setFocus(false);
        }}
      >
        {field(false)}
        {searching && !full && (
          <div className="suggest">
            {results()}
            <button
              type="button"
              className="all-results"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => go()}
            >
              Все результаты{status === "ready" && ` · ${total}`}
              <Icon name="chevron" size={16} />
            </button>
          </div>
        )}
      </form>
      <DeferredDialog open={full}>
        {(Dialog) => (
          <Dialog.Root
            open={full}
            onOpenChange={(v) => {
              if (!v) close();
            }}
          >
            <Dialog.Portal>
              <Dialog.Content
                className="search-screen"
                aria-describedby={undefined}
                onOpenAutoFocus={(e) => {
                  e.preventDefault();
                  modal.current?.focus({ preventScroll: true });
                }}
                onCloseAutoFocus={(e) => {
                  e.preventDefault();
                  restore.current = true;
                  requestAnimationFrame(() => {
                    restore.current = false;
                  });
                }}
                onEscapeKeyDown={(e) => {
                  e.preventDefault();
                  if (q) clear();
                  else close();
                }}
              >
                <Dialog.Title className="sr-only">
                  Поиск по магазину
                </Dialog.Title>
                <div className="search-screen-tools">
                  {phone && (
                    <button
                      className="phone-trigger"
                      type="button"
                      onClick={() => {
                        close();
                        onPhones?.();
                      }}
                    >
                      {phone}
                      <Icon name="down" size={16} />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Личный кабинет"
                    onClick={() => {
                      close();
                      open("account");
                    }}
                  >
                    <Icon name="user" />
                  </button>
                  <button type="button" aria-label="Отмена" onClick={close}>
                    <Icon name="close" />
                  </button>
                </div>
                <div className="search-screen-head">
                  <form
                    role="search"
                    aria-label="Полноэкранный поиск"
                    className="searchbox"
                    onSubmit={submit}
                  >
                    {field(true)}
                  </form>
                </div>
                <div
                  className="search-screen-body scroll-area"
                  onScroll={() => modal.current?.blur()}
                  onTouchMove={() => modal.current?.blur()}
                  onWheel={() => modal.current?.blur()}
                >
                  {searching ? results() : null}
                  {!searching && recent.length > 0 && (
                    <div>
                      <h3>История</h3>
                      <div className="search-chips">
                        {recent.map((text) => (
                          <div key={text} className="recent-row">
                            <button
                              type="button"
                              onClick={() => {
                                setQ(text);
                                modal.current?.focus();
                              }}
                            >
                              {text}
                            </button>
                            <button
                              type="button"
                              aria-label={"Удалить запрос " + text}
                              onClick={() =>
                                save(recent.filter((t) => t !== text))
                              }
                            >
                              <Icon name="close" size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {!searching && popular()}
                  {(!searching || (status === "ready" && !items.length)) &&
                    recommended.length > 0 && (
                      <div
                        className="search-recommendations"
                        onClickCapture={(event) => {
                          const link = (event.target as Element).closest(
                            "a[href]",
                          );
                          if (
                            !(link instanceof HTMLAnchorElement) ||
                            event.metaKey ||
                            event.ctrlKey ||
                            event.shiftKey ||
                            event.altKey
                          )
                            return;
                          // Replace the search modal's history entry with the selected product.
                          event.preventDefault();
                          setFull(false);
                          setFocus(false);
                          router.replace(link.pathname + link.search);
                        }}
                      >
                        <ProductRail
                          title={
                            searching
                              ? "Возможно, вам подойдёт"
                              : "Популярные товары"
                          }
                          products={recommended}
                        />
                      </div>
                    )}
                </div>
                {q.trim().length >= 2 && (status !== "ready" || total > 0) && (
                  <div className="search-screen-bottom">
                    <button className="btn primary" onClick={() => go()}>
                      Показать все результаты
                      {status === "ready" && ` · ${total}`}
                    </button>
                  </div>
                )}
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        )}
      </DeferredDialog>
    </>
  );
}
