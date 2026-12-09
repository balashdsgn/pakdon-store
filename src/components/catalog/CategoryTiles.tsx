import type { CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Category } from "@/lib/api/types";
import { frameProperties, storefrontPlacements } from "./storefront-placements";

/**
 * Category shortcuts in the spirit of Avito's home grid: short labels,
 * tiles of different widths and a large product picture that runs off the
 * bottom-right corner.
 *
 * Phone/tablet: two rows scroll together. Widths are chosen so both rows
 * end at the same point (row 1 has one tile less, so it is one gap wider).
 * Desktop: two rows on a 12-column grid without scrolling; three
 * secondary categories are hidden there (they stay in the sidebar).
 */
type Tile = { slug: string; label: string; w: number; span?: number };

const allTile: Tile = { slug: "all", label: "Все", w: 4.5 };
const rowOne: Tile[] = [
  allTile,
  { slug: "vpp-plenka", label: "Пузырчатая плёнка", w: 9, span: 3 },
  { slug: "kurerskie-pakety", label: "Курьерские пакеты", w: 8, span: 2 },
  { slug: "teploizolyaciya", label: "Теплоизоляция", w: 8.5, span: 2 },
  { slug: "zip-pakety", label: "Зип-пакеты", w: 7.5, span: 2 },
  { slug: "vspenennyj-polietilen", label: "Пенополиэтилен", w: 9, span: 3 },
];
const rowTwo: Tile[] = [
  { slug: "paket-vpp", label: "Пакеты ВПП", w: 7, span: 3 },
  { slug: "teplichnaya-plenka", label: "Тепличная плёнка", w: 8, span: 3 },
  { slug: "skotch", label: "Скотч", w: 5.5, span: 2 },
  { slug: "stretch", label: "Стрейч-плёнка", w: 7.5, span: 2 },
  { slug: "pakety-pvd", label: "Пакеты ПВД", w: 6.5, span: 2 },
  { slug: "pvd-plenka", label: "ПВД плёнка", w: 6 },
  { slug: "samokleyashchiesya-karmany", label: "Карманы", w: 5.5 },
];
/** Desktop order: row 1 then row 2, each summing to 12 columns. */
const desktopOrder = [
  "vpp-plenka",
  "paket-vpp",
  "kurerskie-pakety",
  "teploizolyaciya",
  "skotch",
  "stretch",
  "teplichnaya-plenka",
  "zip-pakety",
  "pakety-pvd",
  "vspenennyj-polietilen",
];
const storefrontLabels: Record<string, string> = {
  "vpp-plenka": "Воздушно-пузырчатая плёнка",
  teploizolyaciya: "Теплоизоляция",
  stretch: "Стретч плёнка",
};
const squareTiles = new Set(["all", "korobki", "skotch", "doypak"]);
const glow = new Set(["teplichnaya-plenka", "teploizolyaciya"]);

export function CategoryTiles({
  categories,
  expanded = false,
  storefront = false,
}: {
  categories: Category[];
  expanded?: boolean;
  storefront?: boolean;
}) {
  const categoriesBySlug = new Map(categories.map((c) => [c.slug, c]));
  const tile = (t: Tile) => {
    if (t.slug !== "all" && !categoriesBySlug.has(t.slug)) return null;
    const artwork = expanded ? categoriesBySlug.get(t.slug)?.tile : undefined;
    const order = desktopOrder.indexOf(t.slug);
    const placement = storefront ? storefrontPlacements[t.slug] : undefined;
    return (
      <Link
        transitionTypes={["nav-forward"]}
        key={t.slug}
        href={t.slug === "all" ? "/catalog" : "/catalog/" + t.slug}
        className="cat-tile"
        data-artwork={artwork ? true : undefined}
        data-glow={(!artwork && glow.has(t.slug)) || undefined}
        data-square={(storefront && squareTiles.has(t.slug)) || undefined}
        data-desktop={order >= 0 || undefined}
        data-rotated={placement?.rotated}
        style={
          {
            "--tile-w": t.w + "rem",
            "--tile-span": t.span ?? 2,
            "--tile-order": order,
            ...(placement && frameProperties("phone", placement.phone)),
            ...(placement && frameProperties("desktop", placement.desktop)),
          } as CSSProperties
        }
      >
        <span className="cat-tile-label">
          {storefront && t.slug === "doypak" ? <>Пакеты дой-<br />пак</> : (artwork?.label ?? t.label)}
        </span>
        <Image
          className="cat-tile-art"
          src={artwork?.image ?? placement?.image ?? "/images/categories/" + t.slug + ".webp"}
          width={artwork ? 696 : 240}
          height={artwork ? 608 : 240}
          alt=""
          sizes={
            expanded
              ? "(max-width: 767px) 46vw, (max-width: 1199px) 32vw, 18vw"
              : storefront ? "(min-width: 1200px) 7rem, 5.5rem" : "(max-width: 1199px) 22vw, 10vw"
          }
        />
      </Link>
    );
  };
  const extra = categories
    .filter((c) => ![...rowOne, ...rowTwo].some((t) => t.slug === c.slug))
    .map((c) => ({ slug: c.slug, label: c.name, w: 9 }));
  if (storefront) {
    const bySlug = new Map(
      [allTile, ...categories.map((c) => ({
        slug: c.slug, label: storefrontLabels[c.slug] ?? c.name, w: 0,
      }))].map((t) => [t.slug, t]),
    );
    const rows = [
      [
        "all",
        "vpp-plenka",
        "kurerskie-pakety",
        "zip-pakety",
        "teplichnaya-plenka",
        "teploizolyaciya",
        "korobki",
        "pochtovye-pakety",
        "termoetiketki",
      ],
      [
        "paket-vpp",
        "pakety-pvd",
        "pvd-plenka",
        "samokleyashchiesya-karmany",
        "skotch",
        "vspenennyj-polietilen",
        "stretch",
        "doypak",
        "termousadochnaya-plenka",
      ],
    ];
    return (
      <nav
        className="cat-tiles storefront-tiles"
        aria-label="Категории товаров"
        data-edge-ok=""
      >
        {rows.map((row) => (
          <div className="cat-tiles-row" key={row[0]}>
            {row.flatMap((slug) => {
              const item = bySlug.get(slug);
              return item ? [tile(item)] : [];
            })}
          </div>
        ))}
      </nav>
    );
  }
  if (expanded)
    return (
      <div className="cat-grid">
        {categories.map((c) => tile({ slug: c.slug, label: c.name, w: 0 }))}
      </div>
    );
  return (
    <nav className="cat-tiles" aria-label="Категории товаров" data-edge-ok="">
      <div className="cat-tiles-row">{rowOne.map(tile)}</div>
      <div className="cat-tiles-row">{rowTwo.map(tile)}</div>
    </nav>
  );
}
