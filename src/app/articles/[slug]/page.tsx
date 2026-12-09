import { bindShortWords } from "@/lib/format/typography";
import { RouteTransition } from "@/components/layout/RouteTransition";
import { Children, Fragment, type ReactNode } from "react";
import type { Metadata } from "next";
import { PhotoImage as Image } from "@/components/ui/PhotoImage";
import Link from "@/components/ui/StoreLink";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { ProductRail } from "@/components/catalog/ProductRail";
import { ArticleCard } from "@/components/editorial/ArticleCard";
import { ArticleToc } from "@/components/editorial/ArticleToc";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { catalog } from "@/lib/api/catalog";
import { content } from "@/lib/content";
import { absoluteUrl, editorialMetadata } from "@/lib/content/metadata";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

function bindParagraph(children: ReactNode) {
  return Children.map(children, (child) =>
    typeof child === "string" ? bindShortWords(child) : child,
  );
}
export async function generateStaticParams() {
  return (await content.getArticles()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await content.getArticle(slug);
  if (!article) return {};
  const data = editorialMetadata(
    article.title,
    article.excerpt,
    "/articles/" + slug,
    article.cover,
  );
  return {
    ...data,
    openGraph: {
      ...data.openGraph,
      type: "article",
      publishedTime: article.date,
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await content.getArticle(slug);
  if (!article) notFound();
  const [allArticles, products, category] = await Promise.all([
    content.getArticles(),
    catalog.getProducts({ category: article.catalogCategory, pageSize: 8 }),
    catalog.getCategory(article.catalogCategory),
  ]);
  const related = article.related
    .flatMap((id) => allArticles.find((item) => item.slug === id) ?? [])
    .slice(0, 3);
  const items = article.sections.map(({ id, title }) => ({ id, title }));
  const withExamples = products.items.length > 0;
  if (withExamples)
    items.splice(2, 0, {
      id: "primery-iz-kataloga",
      title: "Примеры из каталога",
    });

  const pathname = "/articles/" + slug;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: article.title,
        description: article.excerpt,
        image: absoluteUrl(article.cover),
        datePublished: article.date,
        author: { "@type": "Organization", name: "ПолиАэрПак-Дон" },
        mainEntityOfPage: absoluteUrl(pathname),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Главная",
            item: absoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Статьи",
            item: absoluteUrl("/articles"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: article.title,
            item: absoluteUrl(pathname),
          },
        ],
      },
    ],
  };

  return (
    <RouteTransition>
      <div className="ed-page">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
          }}
        />
        <Breadcrumbs
          items={[
            { label: "Главная", href: "/" },
            { label: "Статьи", href: "/articles" },
            { label: article.title },
          ]}
        />
        <article className="ed-story-grid">
          <header className="ed-story-hero">
            <Image
              src={article.cover}
              alt=""
              fill
              preload
              sizes="(max-width:1199px) 94vw, 46vw"
            />
            <h1>{bindShortWords(article.title)}</h1>
          </header>
          <ArticleToc items={items} minutes={article.readingTime} />
          <div className="ed-story-content">
            {article.sections.map((section, index) => (
              <Fragment key={section.id}>
                <section className="ed-prose" id={section.id}>
                  <h2>{bindShortWords(section.title)}</h2>
                  {section.format === "local-mdx" ? (
                    <MDXRemote
                      source={section.source}
                      components={{
                        p: ({ children }) => <p>{bindParagraph(children)}</p>,
                        li: ({ children }) => (
                          <li>{bindParagraph(children)}</li>
                        ),
                      }}
                    />
                  ) : (
                    section.source
                      .split(/\n\s*\n/)
                      .map((part, i) => <p key={i}>{bindShortWords(part)}</p>)
                  )}
                </section>
                {index === 1 && (
                  <>
                    {withExamples && (
                      <div className="ed-examples" id="primery-iz-kataloga">
                        <ProductRail
                          title="Примеры из каталога"
                          products={products.items}
                        />
                      </div>
                    )}
                    <div className="ed-gallery">
                      <div>
                        <Image
                          src={article.cover}
                          alt={article.title}
                          width={600}
                          height={410}
                          sizes="(max-width:1199px) 45vw, 22vw"
                        />
                      </div>
                      <div>
                        <Image
                          src={
                            article.galleryImage ??
                            products.items[0]?.images[0]?.src ??
                            article.cover
                          }
                          alt={
                            article.galleryAlt ??
                            products.items[0]?.name ??
                            article.title
                          }
                          width={600}
                          height={410}
                          sizes="(max-width:1199px) 45vw, 22vw"
                        />
                      </div>
                    </div>
                  </>
                )}
              </Fragment>
            ))}
            <div className="ed-actions">
              <Link
                className="ed-primary"
                href={"/catalog/" + article.catalogCategory}
              >
                {article.catalogCategory === "paket-vpp"
                  ? "Каталог пакетов ВПП"
                  : (category?.name ?? "Перейти в каталог")}
              </Link>
              <Link className="ed-secondary" href="/calculator">
                Калькулятор пакетов ВПП
              </Link>
            </div>
          </div>
        </article>
        {related.length > 0 && (
          <section className="ed-related">
            <h2>Читайте также</h2>
            <div className="ed-grid">
              {related.map((item) => (
                <ArticleCard key={item.slug} article={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </RouteTransition>
  );
}
