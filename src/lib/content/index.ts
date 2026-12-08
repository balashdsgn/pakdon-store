import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import matter from "gray-matter";
import { z } from "zod";
import {
  topics,
  type Article,
  type ArticleListItem,
  type ArticleSection,
  type ArticleQuery,
  type ContentRepository,
} from "./types";

export type {
  Article,
  ArticleListItem,
  ArticleSection,
  ArticleQuery,
  ContentRepository,
} from "./types";

const slugs = [
  "kak-vybrat-razmer-puzyrchatogo-paketa",
  "dvuhsloynaya-ili-trehsloynaya-vpp",
  "kraft-lavsan-ili-prozrachnyy",
  "skolko-plyonki-nuzhno-na-pereezd",
  "kurerskie-pakety-dlya-marketpleysov",
  "streych-plyonka-ruchnaya-ili-mashinnaya",
];

const fields = z.object({
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  category: z.enum(topics),
  badge: z.string(),
  cover: z.string().startsWith("/images/"),
  galleryImage: z.string().startsWith("/images/").optional(),
  galleryAlt: z.string().optional(),
  excerpt: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  related: z.array(z.string()),
  catalogCategory: z.string(),
});

function listItem(article: Article): ArticleListItem {
  const { sections, ...entry } = article;
  void sections;
  return entry;
}

const loadLocal = cache(async (slug: string): Promise<Article | null> => {
  if (!slugs.includes(slug)) return null;
  const file = path.join(
    process.cwd(),
    "src",
    "content",
    "articles",
    slug + ".mdx",
  );
  const parsed = matter(await readFile(file, "utf8"));
  const head = fields.parse(parsed.data);
  const parts = parsed.content.trim().split(/^## /m).filter(Boolean);
  const sections: ArticleSection[] = parts.map((part, index) => {
    const lineBreak = part.indexOf("\n");
    return {
      id: "razdel-" + (index + 1),
      title: part.slice(0, lineBreak).trim(),
      source: part.slice(lineBreak + 1).trim(),
      format: "local-mdx",
    };
  });
  const wordCount =
    parsed.content.match(/[\p{L}\p{N}]+(?:[-‑][\p{L}\p{N}]+)*/gu)?.length ?? 0;
  return {
    ...head,
    sections,
    readingTime: Math.max(1, Math.ceil(wordCount / 220)),
  };
});

const loadIndex = cache(async () => {
  const articles = await Promise.all(slugs.map(loadLocal));
  return articles
    .filter((article): article is Article => article !== null)
    .map(listItem);
});

const mock: ContentRepository = {
  async getArticles(query = {}) {
    const q = query.q?.trim().toLocaleLowerCase("ru") ?? "";
    const articles = (await loadIndex()).filter(
      (item) =>
        (!query.category || query.category === item.catalogCategory) &&
        (!query.topic || query.topic === item.category) &&
        (!q ||
          [item.title, item.category, item.excerpt]
            .join(" ")
            .toLocaleLowerCase("ru")
            .includes(q)),
    );
    return articles.sort((a, b) => {
      if (query.sort === "shortest")
        return a.readingTime - b.readingTime || b.date.localeCompare(a.date);
      return query.sort === "oldest"
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date);
    });
  },
  getArticle: loadLocal,
};

const remoteItem = fields.extend({ readingTime: z.number().int().positive() });
const remoteSection = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string(),
  source: z.string(),
});

async function request(endpoint: string, query?: ArticleQuery) {
  const base = process.env.API_BASE_URL;
  if (!base) throw new Error("Для загрузки статей укажите API_BASE_URL.");
  const url = new URL(endpoint, base.replace(/\/?$/, "/"));
  if (query)
    for (const [key, value] of Object.entries(query))
      if (value) url.searchParams.set(key, value);
  return fetch(url, { next: { revalidate: 300 } });
}

const http: ContentRepository = {
  async getArticles(query) {
    const response = await request("articles", query);
    if (!response.ok) throw new Error("Не удалось загрузить список статей.");
    return z.array(remoteItem).parse(await response.json());
  },
  async getArticle(slug) {
    const response = await request("articles/" + encodeURIComponent(slug));
    if (response.status === 404) return null;
    if (!response.ok) throw new Error("Не удалось загрузить статью.");
    const article = remoteItem
      .extend({ sections: z.array(remoteSection) })
      .parse(await response.json());
    return {
      ...article,
      sections: article.sections.map((section) => ({
        ...section,
        format: "text" as const,
      })),
    };
  },
};

export const content: ContentRepository =
  process.env.DATA_SOURCE === "http" ? http : mock;
