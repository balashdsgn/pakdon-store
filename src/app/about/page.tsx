import { isPageAvailable } from "@/lib/page-availability";
import { notFound } from "next/navigation";
import { bindShortWords } from "@/lib/format/typography";
import { PhotoImage as Image } from "@/components/ui/PhotoImage";
import Link from "@/components/ui/StoreLink";
import { CategoryTiles } from "@/components/catalog/CategoryTiles";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { LeadButton } from "@/components/ui/state";
import { Stat } from "@/components/ui/Stat";
import { RouteTransition } from "@/components/layout/RouteTransition";
import { catalog } from "@/lib/api/catalog";
import { JsonLd } from "@/lib/seo/JsonLd";
import { pageMeta, siteUrl } from "@/lib/seo/metadata";
import { FactoryMap } from "./FactoryMap";
import "@/styles/editorial.css";
import "@/styles/checkout.css";
import "./about.css";

export function generateMetadata() {
  return pageMeta(
    "О заводе «ПолиАэрПак-Дон»",
    "Производство воздушно-пузырчатой плёнки и упаковки. Продукция, оптовые условия и контакты заводов в Ростове-на-Дону и Краснодаре.",
    "/about",
    "/images/editorial/factory-02.webp",
  );
}
const clients = ["М.Видео", "Яндекс", "Почта России", "Ozon", "СДЭК"];
export default async function AboutPage() {
  if (!isPageAvailable("/about")) notFound();
  const [contacts, categories] = await Promise.all([
    catalog.getContacts(),
    catalog.getCategories(),
  ]);
  const { company, factories } = contacts;
  return (
    <RouteTransition>
      <div className="ed-page about-page">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            "@id": new URL("/#organization", siteUrl).href,
            name: company.name,
            foundingDate: "1998",
            url: siteUrl,
            taxID: company.inn,
            email: company.email,
            location: factories.map((f) => ({
              "@type": "Place",
              name: "Завод «ПолиАэрПак» · " + f.city,
              telephone: f.phone,
              address: {
                "@type": "PostalAddress",
                addressLocality: f.city,
                addressCountry: "RU",
                ...(!f.placeholder && { streetAddress: f.address }),
              },
            })),
          }}
        />
        <Breadcrumbs items={[{ label: "О компании" }]} />
        <header className="ed-wholesale-hero about-hero">
          <div>
            <h1>Завод «ПолиАэрПак-Дон»</h1>
            <p>
              {bindShortWords(
                "Производим воздушно-пузырчатую плёнку и упаковку с 1998 года.",
              )}
            </p>
          </div>
          <Image
            src="/images/editorial/factory-02.webp"
            alt=""
            width={840}
            height={720}
            preload
            sizes="(max-width:767px) 40vw, 25vw"
          />
        </header>
        <dl className="about-stats">
          <Stat label="Начали производство" value="1998 год" />
          <Stat label="Ростов-на-Дону и Краснодар" value="2 завода" />
          <Stat label="Более 3 000 отзывов на Ozon" value="5,0 из 5" />
          <Stat label="Доставка транспортом завода" value="До 3 дней" />
        </dl>
        <section className="stack">
          <h2>{bindShortWords("Что производим")}</h2>
          <CategoryTiles categories={categories} />
        </section>
        <section className="ed-wholesale-card">
          <h2>{bindShortWords("Кто использует нашу упаковку")}</h2>
          <div className="about-clients">
            {clients.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
        </section>
        <div className="about-columns">
          <section className="ed-wholesale-card">
            <h2>{bindShortWords("Пакеты по вашим размерам")}</h2>
            <p>
              {bindShortWords(
                "Минимальный тираж — 1 000 штук, срок производства — от 5 дней. Для крафтовых пакетов по индивидуальным размерам минимальный тираж — 30 000 штук.",
              )}
            </p>
            <Link href="/calculator" className="btn primary">
              Рассчитать пакет
            </Link>
          </section>
          <section className="ed-wholesale-card">
            <h2>{bindShortWords("Поставки для бизнеса")}</h2>
            <p>
              {bindShortWords(
                "Цены включают НДС. Поставляем упаковку по 44-ФЗ и 223-ФЗ. Для юрлиц доступна отсрочка до 30 дней по согласованию с менеджером.",
              )}
            </p>
            <Link href="/wholesale" className="btn primary">
              Оптовый каталог
            </Link>
          </section>
        </div>
        <section className="ed-wholesale-card">
          <h2>{bindShortWords("Контакты заводов")}</h2>
          <div className="about-columns">
            {factories.map((f) => (
              <section key={f.id} id={"factory-" + f.id} tabIndex={-1}>
                <h3>{f.city}</h3>
                <a
                  className="plain-link"
                  href={"tel:+" + f.phone.replace(/\D/g, "")}
                >
                  {f.phone}
                </a>
                <p>{bindShortWords(f.address)}</p>
                <p>{company.schedule}</p>
                <a
                  className="plain-link"
                  href={f.yandexUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  Построить маршрут
                </a>
              </section>
            ))}
          </div>
          <FactoryMap factories={factories} />
        </section>
        <section className="ed-wholesale-card">
          <h2>{bindShortWords("Реквизиты")}</h2>
          <p>{company.name}</p>
          <p>
            ИНН {company.inn} · КПП {company.kpp} · ОГРН {company.ogrn}
          </p>
          <p>{bindShortWords(company.legalAddress)}</p>
          <LeadButton
            kind="company"
            className="btn secondary"
            title="Реквизиты компании"
          >
            Посмотреть и скопировать реквизиты
          </LeadButton>
        </section>
      </div>
    </RouteTransition>
  );
}
