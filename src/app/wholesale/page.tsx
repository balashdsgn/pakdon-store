import { isPageAvailable } from "@/lib/page-availability";
import { notFound } from "next/navigation";
import { bindShortWords } from "@/lib/format/typography";
import { RouteTransition } from "@/components/layout/RouteTransition";
import { PhotoImage as Image } from "@/components/ui/PhotoImage";
import Link from "@/components/ui/StoreLink";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Icon } from "@/components/ui/Icon";
import { Stat } from "@/components/ui/Stat";
import {
  WholesaleRequest,
  CatalogTrigger,
  CatalogForm,
} from "@/components/forms/WholesaleRequest";
import { catalog } from "@/lib/api/catalog";
import { editorialMetadata } from "@/lib/content/metadata";
import "@/styles/editorial.css";

export const metadata = editorialMetadata(
  "Оптовый каталог упаковки",
  "Упаковка от завода для бизнеса. Условия отсрочки, доставка, цены по объёму и каталог для скачивания.",
  "/wholesale",
  "/images/category-covers/wholesale.webp",
);

const features = [
  {
    icon: "wholesale",
    title: "Отсрочка для юрлиц",
    text: "До 30 дней под 0%. Условия и доступный лимит уточнит менеджер.",
  },
  {
    icon: "delivery",
    title: "Доставка до 3 дней",
    text: "По Ростову-на-Дону и Краснодару при заказе от 10 000 ₽ доставка за счёт завода.",
  },
  {
    icon: "calculator",
    title: "По вашим размерам",
    text: "Производство от 5 дней. Для расчёта укажите размер, материал и тираж.",
  },
];

export default async function WholesalePage() {
  if (!isPageAvailable("/wholesale")) notFound();
  const [categories, products] = await Promise.all([
    catalog.getCategories(),
    catalog.getAllProducts(),
  ]);
  const rows = categories
    .filter((entry) => entry.productCount > 0)
    .map((category) => {
      const families = products.filter((p) => p.categoryId === category.id);
      function rate(packs: number) {
        if (!families.length) return "По запросу";
        const discount = Math.min(
          ...families.map((p) =>
            Math.max(
              0,
              ...p.priceTiers
                .filter((t) => t.minPacks <= packs)
                .map((t) => t.discountPercent),
            ),
          ),
        );
        return discount ? "−" + discount + "%" : "Цена каталога";
      }
      return { ...category, small: rate(5), large: rate(10) };
    });
  return (
    <RouteTransition>
      <WholesaleRequest>
        <div className="ed-page">
          <Breadcrumbs items={[{ label: "Оптовый каталог" }]} />
          <header className="ed-wholesale-hero">
            <div>
              <h1>{bindShortWords("Оптовые поставки от завода")}</h1>
              <p>
                {bindShortWords(
                  "Отсрочка 0% до 30 дней для юрлиц. Доставка до 3 дней. Производство по вашим размерам от 5 дней.",
                )}
              </p>
              <CatalogTrigger />
            </div>
            <Image
              src="/images/category-covers/wholesale.webp"
              alt=""
              width={1536}
              height={1536}
              preload
              sizes="(max-width:767px) 32vw, 25vw"
            />
          </header>
          <div className="ed-wholesale-features">
            {features.map((feature) => (
              <section
                key={bindShortWords(feature.title)}
                className="ed-wholesale-card ed-feature"
              >
                <span>
                  <Icon name={feature.icon} size={20} />
                </span>
                <h2>{bindShortWords(feature.title)}</h2>
                <p>{bindShortWords(feature.text)}</p>
              </section>
            ))}
          </div>
          <section className="ed-wholesale-card">
            <h2>{bindShortWords("Скидка за объём")}</h2>
            <p>
              {bindShortWords(
                "Пример расчёта для партии одного варианта. Количество штук в упаковке указано в карточке. Индивидуальные условия согласует менеджер.",
              )}
            </p>
            <div className="wholesale-mobile-prices">
              {rows.map((entry) => (
                <article key={entry.id}>
                  <h3>
                    <Link href={"/catalog/" + entry.slug}>{entry.name}</Link>
                  </h3>
                  <dl>
                    {[
                      ["1–4 уп.", "Цена каталога"],
                      ["От 5 уп.", entry.small],
                      ["От 10 уп.", entry.large],
                    ].map(([label, value]) => (
                      <Stat key={label} label={label} value={value} />
                    ))}
                  </dl>
                </article>
              ))}
            </div>
            <div className="ed-wholesale-table">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Категория</th>
                    <th scope="col">1–4 уп.</th>
                    <th scope="col">От 5 уп.</th>
                    <th scope="col">От 10 уп.</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((entry) => (
                    <tr key={entry.id}>
                      <th scope="row">
                        <Link href={"/catalog/" + entry.slug}>
                          {entry.name}
                        </Link>
                      </th>
                      <td>Цена каталога</td>
                      <td>{entry.small}</td>
                      <td>{entry.large}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <CatalogForm />
          <section className="ed-wholesale-card">
            <h2>{bindShortWords("Работаем по 44-ФЗ и 223-ФЗ")}</h2>
            <p>
              {bindShortWords(
                "Для подбора продукции укажите требования к упаковке, объём партии и город поставки.",
              )}
            </p>
          </section>
        </div>
      </WholesaleRequest>
    </RouteTransition>
  );
}
