import type { CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Category } from "@/lib/api/types";
const first = [
  "all",
  "vpp-plenka",
  "kurerskie-pakety",
  "zip-pakety",
  "teplichnaya-plenka",
  "teploizolyaciya",
];
const second = [
  "paket-vpp",
  "pakety-pvd",
  "pvd-plenka",
  "samokleyashchiesya-karmany",
  "skotch",
  "vspenennyj-polietilen",
  "stretch",
];
const desktopGrid = [
  ["all", 2],
  ["vpp-plenka", 3],
  ["paket-vpp", 3],
  ["kurerskie-pakety", 2],
  ["zip-pakety", 2],
  ["teplichnaya-plenka", 3],
  ["teploizolyaciya", 3],
  ["pakety-pvd", 2],
  ["pvd-plenka", 2],
  ["skotch", 2],
  ["samokleyashchiesya-karmany", 4],
  ["vspenennyj-polietilen", 4],
  ["stretch", 4],
] as const;
export function CategoryTiles({
  categories,
  expanded = false,
}: {
  categories: Category[];
  expanded?: boolean;
}) {
  const tile = (slug: string) => {
    const c = categories.find((c) => c.slug === slug);
    const label =
      slug === "all"
        ? "Все"
        : slug === "skotch"
          ? "Клейкая лента"
          : slug === "teploizolyaciya"
            ? "Теплоизоляция"
            : c?.name;
    if (!label) return null;
    return (
      <Link
        transitionTypes={["nav-forward"]}
        key={slug}
        style={
          {
            "--tile-order": desktopGrid.findIndex(([id]) => id === slug),
            "--tile-span": desktopGrid.find(([id]) => id === slug)?.[1] ?? 2,
          } as CSSProperties
        }
        className={"category-tile tile-" + slug}
        href={slug === "all" ? "/catalog" : "/catalog/" + slug}
      >
        <span>{label}</span>
        <Image
          src={"/images/categories/" + slug + ".webp"}
          width={120}
          height={120}
          alt=""
          sizes="(max-width: 767px) 25vw, 8vw"
        />
      </Link>
    );
  };
  return expanded ? (
    <div className="all-tiles">{[...first.slice(1), ...second].map(tile)}</div>
  ) : (
    <nav
      className="tile-window category-strip bleed-scroll"
      aria-label="Категории товаров"
      data-edge-ok=""
    >
      <div className="tile-row">{first.map(tile)}</div>
      <div className="tile-row">{second.map(tile)}</div>
    </nav>
  );
}
