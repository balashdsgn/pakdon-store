import { bindShortWords } from "@/lib/format/typography";
import { PhotoImage as Image } from "@/components/ui/PhotoImage";
import Link from "@/components/ui/StoreLink";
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
            sizes="(max-width:767px) calc(100vw - 2rem), (max-width:1199px) calc(50vw - 1.5rem), 20.625rem"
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
