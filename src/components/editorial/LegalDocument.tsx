import Link from "next/link";
import { Breadcrumbs } from "@/components/ui";
import { catalog } from "@/lib/api/catalog";
import { legalDocuments, type LegalSlug } from "@/lib/content/legal";
import "@/styles/editorial.css";

export async function LegalDocument({ slug }: { slug: LegalSlug }) {
  const doc = legalDocuments[slug];
  const { company } = await catalog.getContacts();
  return (
    <div className="ed-page">
      <Breadcrumbs items={[{ label: doc.title }]} />
      <article className="ed-legal-shell">
        <header>
          <small>
            Редакция от <time dateTime="2026-12-08">08.12.2026</time> ·
            Демонстрационная версия
          </small>
          <h1>{doc.title}</h1>
        </header>
        <nav aria-label="Содержание документа">
          {doc.sections.map((section, index) => (
            <a key={section.title} href={"#punkt-" + (index + 1)}>
              {section.title}
            </a>
          ))}
        </nav>
        {doc.sections.map((section, index) => (
          <section id={"punkt-" + (index + 1)} key={section.title}>
            <h2>{section.title}</h2>
            <p>{section.text}</p>
          </section>
        ))}
        <section>
          <h2>Контакты оператора</h2>
          <p>
            {company.name}
            <br />
            ИНН {company.inn} · ОГРН {company.ogrn}
            <br />
            {company.legalAddress}
            <br />
            <a href={"mailto:" + company.email}>{company.email}</a>
          </p>
        </section>
        <nav aria-label="Документы магазина">
          {(Object.keys(legalDocuments) as LegalSlug[])
            .filter((key) => key !== slug)
            .map((key) => (
              <Link key={key} href={"/" + key}>
                {legalDocuments[key].title}
              </Link>
            ))}
        </nav>
      </article>
    </div>
  );
}
