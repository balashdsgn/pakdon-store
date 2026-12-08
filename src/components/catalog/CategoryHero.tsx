import Image from "next/image";
import type { Category } from "@/lib/api/types";
export function CategoryHero({ category: c }: { category: Category }) {
  return (
    <div className="category-hero" data-category={c.slug}>
      <Image
        src={c.hero.image}
        alt=""
        width={500}
        height={260}
        sizes="(max-width:767px) 46vw,34vw"
        preload
      />
      <h1>{c.hero.title || c.name}</h1>
      {c.hero.specs.length > 0 && (
        <dl>
          {c.hero.specs.slice(0, 3).map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
