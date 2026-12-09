import Image from "next/image";
import { Stat } from "@/components/ui/Stat";
import type { Category } from "@/lib/api/types";
import { typo } from "@/lib/format/typo";
export function CategoryHero({ category: c }: { category: Category }) {
  return (
    <div className="category-hero" data-category={c.slug}>
      <Image
        src={c.hero.image}
        alt=""
        width={1536}
        height={1536}
        sizes="(max-width:767px) 64vw,(max-width:1199px) 38vw,26vw"
        preload
      />
      <h1>{typo(c.hero.title || c.name)}</h1>
      {c.hero.specs.length > 0 && (
        <dl>
          {c.hero.specs.slice(0, 3).map((s) => (
            <Stat key={s.label} label={s.label} value={typo(s.value)} />
          ))}
        </dl>
      )}
    </div>
  );
}
