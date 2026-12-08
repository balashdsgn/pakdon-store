import { TileStrip } from "./TileStrip";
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
    <TileStrip>
      {Array.from({ length: second.length }, (_, i) => (
        <div className="tile-pair" key={second[i]}>
          {first[i] ? tile(first[i]!) : <span aria-hidden="true" />}
          {tile(second[i]!)}
        </div>
      ))}
    </TileStrip>
  );
}
