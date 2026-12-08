import { bindShortWords } from "@/lib/format/typography";
import Image from "next/image";
import Link from "next/link";
import type { ArticleListItem } from "@/lib/content/types";

export function ArticleCard({ article }: { article: ArticleListItem }) {
  return (
    <article className="ed-card">
      <Link
        transitionTypes={["nav-forward"]}
        href={"/articles/" + article.slug}
        className="ed-card-link"
      >
        <div className="ed-card-photo">
          <Image
            src={article.cover}
            alt=""
            fill
            sizes="(max-width:767px) 94vw, (max-width:1199px) 46vw, 23vw"
          />
          <div className="ed-card-badges">
            <span>{article.badge}</span>
            <span>{article.readingTime} мин чтения</span>
          </div>
        </div>
        <div className="ed-card-copy">
          <h2>{bindShortWords(article.title)}</h2>
          <p>{bindShortWords(article.excerpt)}</p>
          <span className="ed-card-action">Читать статью</span>
        </div>
      </Link>
    </article>
  );
}
