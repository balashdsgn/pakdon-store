"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Icon, useDialog } from "@/components/ui";
import { rememberProductOrigin } from "@/lib/product-navigation";
export type Suggestion = {
  label: string;
  href: string;
  group: "Товары" | "Категории" | "Статьи" | "Контакты";
  image?: string;
  note?: string;
};
function Match({ text, q }: { text: string; q: string }) {
  const i = text
    .toLocaleLowerCase("ru")
    .indexOf(q.trim().toLocaleLowerCase("ru"));
  return i < 0 ? (
    text
  ) : (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.trim().length)}</mark>
      {text.slice(i + q.trim().length)}
    </>
  );
}
export function SearchBox({ onNavigate }: { onNavigate?: () => void }) {
  const [q, setQ] = useState(""),
    [focused, setFocus] = useState(false),
    [items, setItems] = useState<Suggestion[]>([]),
    [index, setIndex] = useState(-1),
    [loaded, setLoaded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter(),
    id = useId(),
    holder = useRef<HTMLFormElement>(null),
    { open } = useDialog();
  const visible = focused && q.trim().length >= 2;
  useEffect(() => {
    setIndex(-1);
    setItems([]);
    setLoaded(false);
    if (!visible) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const r = await fetch("/api/search?q=" + encodeURIComponent(q.trim()), {
          signal: controller.signal,
        });
        if (r.ok) {
          const result = await r.json();
          if (!controller.signal.aborted) {
            setItems(result.items);
            setLoaded(true);
          }
        }
      } catch {}
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, visible]);
  function go(s?: Suggestion) {
    setFocus(false);
    onNavigate?.();
    if (s?.href === "#company") {
      open("company");
      return;
    }
    if (s) rememberProductOrigin(s.href);
    router.push(s?.href ?? "/search?q=" + encodeURIComponent(q.trim()));
  }
  return (
    <form
      ref={holder}
      role="search"
      className="searchbox"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) go(index >= 0 ? items[index] : undefined);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
      }}
    >
      <button aria-label="Найти" type="submit">
        <Icon name="search" size={20} />
      </button>
      <input
        ref={inputRef}
        role="combobox"
        name="q"
        aria-label="Поиск по магазину"
        aria-autocomplete="list"
        aria-controls={id}
        aria-expanded={visible}
        aria-activedescendant={index >= 0 ? id + index : undefined}
        autoComplete="off"
        placeholder="Пакеты ВПП, Реквизиты…"
        value={q}
        onFocus={() => setFocus(true)}
        onChange={(e) => {
          setQ(e.target.value);
          setFocus(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            if (q) setQ("");
            else setFocus(false);
            e.stopPropagation();
          }
          if ((e.key === "ArrowDown" || e.key === "ArrowUp") && items.length) {
            e.preventDefault();
            setIndex(
              (i) =>
                (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) %
                items.length,
            );
            setFocus(true);
          }
        }}
      />
      {q && (
        <button
          className="search-clear"
          type="button"
          aria-label="Очистить поиск"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setQ("");
            inputRef.current?.focus();
          }}
        >
          <Icon name="close" size={16} />
        </button>
      )}
      {visible && (
        <div
          className="suggest"
          id={id}
          role="listbox"
          aria-label="Подсказки поиска"
        >
          {items.length ? (
            items.map((s, i) => (
              <div key={s.href}>
                {items[i - 1]?.group !== s.group && <small>{s.group}</small>}
                <button
                  type="button"
                  role="option"
                  aria-selected={index === i}
                  id={id + i}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(s)}
                >
                  {s.image && (
                    <Image src={s.image} alt="" width={40} height={40} />
                  )}
                  <span>
                    <Match text={s.label} q={q} />
                  </span>
                  {s.note && <small>{s.note}</small>}
                </button>
              </div>
            ))
          ) : (
            <p>{loaded ? "Совпадений нет" : "Ищем…"}</p>
          )}
          <button type="button" className="all-results" onClick={() => go()}>
            Все результаты · {items.length} <Icon name="chevron" size={16} />
          </button>
        </div>
      )}
    </form>
  );
}
