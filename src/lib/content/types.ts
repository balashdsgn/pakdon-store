export const topics = ["Размеры", "Материалы", "Расчёт"] as const;
export type ArticleTopic = (typeof topics)[number];

export interface ArticleListItem {
  slug: string;
  title: string;
  excerpt: string;
  category: ArticleTopic;
  badge: string;
  cover: string;
  galleryImage?: string;
  galleryAlt?: string;
  date: string;
  readingTime: number;
  related: string[];
  catalogCategory: string;
}

export interface ArticleSection {
  id: string;
  title: string;
  source: string;
  format: "local-mdx" | "text";
}

export interface Article extends ArticleListItem {
  sections: ArticleSection[];
}

export interface ArticleQuery {
  q?: string;
  category?: string;
  topic?: ArticleTopic;
  sort?: "newest" | "oldest" | "shortest";
}

export interface ContentRepository {
  getArticles(query?: ArticleQuery): Promise<ArticleListItem[]>;
  getArticle(slug: string): Promise<Article | null>;
}
