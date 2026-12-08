"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { SortControl } from "@/components/ui/SortControl";
import { Icon, Overlay } from "@/components/ui";
import {
  topics,
  type ArticleListItem,
  type ArticleTopic,
} from "@/lib/content/types";
import { ArticleCard } from "./ArticleCard";

const sorts = [
  { value: "newest", label: "Сначала новые" },
  { value: "oldest", label: "Сначала ранние" },
  { value: "shortest", label: "По времени чтения" },
] as const;
type Sort = (typeof sorts)[number]["value"];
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
  const [topic, setTopic] = useState<ArticleTopic | "">("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [panel, setPanel] = useState(false);
  const results = useMemo(
    () =>
      articles
        .filter(
          (entry) =>
            (!topic || topic === entry.category) &&
            (!category || category === entry.catalogCategory),
        )
        .sort((a, b) =>
          sort === "oldest"
            ? a.date.localeCompare(b.date)
            : sort === "shortest"
              ? a.readingTime - b.readingTime || b.date.localeCompare(a.date)
              : b.date.localeCompare(a.date),
        ),
    [articles, category, sort, topic],
  );

  return (
    <>
      <div
        className="ed-filterbar bleed-scroll"
        role="group"
        aria-label="Фильтры статей"
      >
        <SortControl
          value={sort}
          options={sorts}
          onChange={setSort}
          defaultValue="newest"
        />
        <button
          type="button"
          className="ed-filter-icon"
          aria-label="Фильтр по категории товара"
          aria-haspopup="dialog"
          aria-expanded={panel}
          data-active={Boolean(category)}
          onClick={() => setPanel(true)}
        >
          <Image
            src="/images/editorial/filter.svg"
            width={20}
            height={20}
            alt=""
          />
        </button>
        {topics.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={topic === item}
            onClick={() => setTopic(topic === item ? "" : item)}
          >
            {item}
          </button>
        ))}
      </div>
      {(topic || category) && (
        <div className="ed-applied row" aria-label="Применённые фильтры">
          {topic && (
            <button
              className="chip"
              onClick={() => setTopic("")}
              aria-label={"Убрать фильтр " + topic}
            >
              {topic}
              <Icon name="close" size={14} />
            </button>
          )}
          {category && (
            <button
              className="chip"
              onClick={() => setCategory("")}
              aria-label={
                "Убрать фильтр " +
                (categories.find((c) => c.slug === category)?.name ?? category)
              }
            >
              {categories.find((c) => c.slug === category)?.name}
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
      )}
      <p className="ed-sr" role="status">
        Найдено статей: {results.length}
      </p>
      {results.length ? (
        <div className="ed-grid">
          {results.map((entry) => (
            <ArticleCard article={entry} key={entry.slug} />
          ))}
        </div>
      ) : (
        <section className="ed-empty">
          <h2>Статей с такими фильтрами пока нет</h2>
          <button
            className="ed-primary"
            type="button"
            onClick={() => {
              setCategory("");
              setTopic("");
            }}
          >
            Сбросить фильтры
          </button>
        </section>
      )}
      <Overlay
        title="Категория товара"
        open={panel}
        onClose={() => setPanel(false)}
      >
        <div className="ed-options">
          {[{ slug: "", name: "Все категории" }, ...categories].map((item) => (
            <button
              key={item.slug}
              type="button"
              aria-pressed={category === item.slug}
              onClick={() => {
                setCategory(item.slug);
                setPanel(false);
              }}
            >
              {item.name}
            </button>
          ))}
        </div>
      </Overlay>
    </>
  );
}
