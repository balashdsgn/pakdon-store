"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  LazyMotion,
  domAnimation,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";
import * as m from "motion/react-m";
import { Icon } from "@/components/ui/Icon";
import {
  topics,
  type ArticleListItem,
  type ArticleTopic,
} from "@/lib/content/types";
import { ArticleCard } from "./ArticleCard";

export interface FilterCategory {
  slug: string;
  name: string;
}

export function ArticleFilters({
  articles,
  categories,
}: {
  articles: ArticleListItem[];
  categories: FilterCategory[];
}) {
  const [{ topic, category }, setFilters] = useState<{
    topic: ArticleTopic[];
    category: string[];
  }>({ topic: [], category: [] });
  const body = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});
  const active = Boolean(topic.length || category.length);
  const reduced = useReducedMotion();
  const footerMotion = useRef<Animation | undefined>(undefined);
  useEffect(() => () => footerMotion.current?.cancel(), []);
  function apply(next: { topic?: ArticleTopic[]; category?: string[] }) {
    const updated = { topic, category, ...next };
    if (topic === updated.topic && category === updated.category) return;
    const footer = document.querySelector<HTMLElement>("footer.footer");
    if (reduced || !footer?.animate) {
      setFilters(updated);
      return;
    }
    // Filtering may remove an entire row. Keep the footer at its visible
    // position on that frame, then move it to the new end of the page.
    const previousTop = footer.getBoundingClientRect().top;
    footerMotion.current?.cancel();
    flushSync(() => setFilters(updated));
    const offset = previousTop - footer.getBoundingClientRect().top;
    if (Math.abs(offset) < 1) return;
    const style = getComputedStyle(footer);
    footerMotion.current = footer.animate(
      [
        { transform: `translateY(${offset}px)` },
        { transform: "translateY(0)" },
      ],
      {
        duration: parseFloat(style.getPropertyValue("--dur-slow")),
        easing: style.getPropertyValue("--ease-in-out").trim(),
      },
    );
  }
  useLayoutEffect(() => {
    const stack = body.current;
    const row = chips.current;
    if (!stack || !active || !row) {
      stack?.style.removeProperty("--applied-height");
      return;
    }
    // Measure the actual row, including wrapped chips and its gap to the articles.
    const measure = () =>
      stack.style.setProperty(
        "--applied-height",
        row.getBoundingClientRect().height + "px",
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, [active, category, topic]);
  const results = useMemo(
    () =>
      articles
        .filter(
          (entry) =>
            (!topic.length || topic.includes(entry.category)) &&
            (!category.length || category.includes(entry.catalogCategory)),
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [articles, category, topic],
  );

  return (
    <LazyMotion features={domAnimation}>
      <>
        <div
          className="ed-article-filters"
          role="group"
          aria-label="Фильтры статей"
        >
          <div role="group" aria-labelledby="article-categories">
            <span id="article-categories">Категории товаров</span>
            <div className="ed-filterbar">
              {categories.map(({ slug, name }) => (
                <button
                  key={slug}
                  ref={(node) => {
                    triggers.current[slug] = node;
                  }}
                  type="button"
                  aria-pressed={category.includes(slug)}
                  onClick={() =>
                    apply({
                      category: category.includes(slug)
                        ? category.filter((value) => value !== slug)
                        : [...category, slug],
                    })
                  }
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div role="group" aria-labelledby="article-topics">
            <span id="article-topics">Темы статей</span>
            <div className="ed-filterbar">
              {topics.map((item) => (
                <button
                  key={item}
                  ref={(node) => {
                    triggers.current[item] = node;
                  }}
                  type="button"
                  aria-pressed={topic.includes(item)}
                  onClick={() =>
                    apply({
                      topic: topic.includes(item)
                        ? topic.filter((value) => value !== item)
                        : [...topic, item],
                    })
                  }
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="ed-filter-results" ref={body}>
          <div
            className="ed-applied-layer"
            role={active ? "group" : undefined}
            aria-label={active ? "Применённые фильтры" : undefined}
            inert={!active}
          >
            <AnimatePresence initial={false}>
              {active && (
                <m.div
                  key="applied"
                  className="ed-applied row"
                  ref={chips}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.16 }}
                >
                  {topic.map((item) => (
                    <button
                      key={item}
                      className="chip"
                      onClick={() => {
                        triggers.current[item]?.focus({
                          preventScroll: true,
                        });
                        apply({
                          topic: topic.filter((value) => value !== item),
                        });
                      }}
                      aria-label={"Убрать фильтр " + item}
                    >
                      {item}
                      <Icon name="close" size={14} />
                    </button>
                  ))}
                  {category.map((slug) => (
                    <button
                      key={slug}
                      className="chip"
                      onClick={() => {
                        triggers.current[slug]?.focus({ preventScroll: true });
                        apply({
                          category: category.filter((value) => value !== slug),
                        });
                      }}
                      aria-label={
                        "Убрать фильтр " +
                        (categories.find((c) => c.slug === slug)?.name ?? slug)
                      }
                    >
                      {categories.find((c) => c.slug === slug)?.name}
                      <Icon name="close" size={14} />
                    </button>
                  ))}
                </m.div>
              )}
            </AnimatePresence>
          </div>
          <p className="ed-sr" role="status">
            Найдено статей: {results.length}
          </p>
          <div className="ed-filtered-list">
            {results.length ? (
              <div className="ed-grid" key={`${topic}/${category}`}>
                {results.map((entry) => (
                  <ArticleCard article={entry} key={entry.slug} />
                ))}
              </div>
            ) : (
              <section className="ed-empty">
                <h2>Статей с такими фильтрами пока нет</h2>
                <button
                  className="ed-primary"
                  type="button"
                  onClick={() => {
                    Object.values(triggers.current)
                      .find(Boolean)
                      ?.focus({ preventScroll: true });
                    apply({ category: [], topic: [] });
                  }}
                >
                  Сбросить фильтры
                </button>
              </section>
            )}
          </div>
        </div>
      </>
    </LazyMotion>
  );
}
