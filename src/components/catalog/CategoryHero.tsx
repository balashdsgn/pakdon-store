import { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import { blurFor } from "@/lib/image-preview";
import { PhotoImage as Image } from "@/components/ui/PhotoImage";
import { Stat } from "@/components/ui/Stat";
import type { Category } from "@/lib/api/types";
import { typo } from "@/lib/format/typo";
export function CategoryHero({ category: c }: { category: Category }) {
  const artwork = c.hero.artwork;
  const desktopSizes = "(min-width:1200px) 20.9375rem, min(34.5vw, 20.9375rem)";
  const phonePreview = artwork && blurFor(artwork.phone);
  const phone =
    artwork &&
    getImageProps({
      src: artwork.phone,
      width: 750,
      height: 540,
      sizes: "15.625rem",
      alt: "",
    }).props;
  return (
    <div className="category-hero" data-category={c.slug}>
      {artwork && phone ? (
        <picture
          style={
            {
              "--phone-preview": phonePreview
                ? `url("${phonePreview}")`
                : undefined,
            } as CSSProperties
          }
        >
          <source
            media="(width < 48em)"
            sizes={phone.sizes}
            srcSet={phone.srcSet}
          />
          <Image
            src={artwork.desktop}
            width={1005}
            height={495}
            alt=""
            loading="eager"
            fetchPriority="high"
            sizes={desktopSizes}
          />
        </picture>
      ) : (
        <Image
          src={c.hero.image}
          alt=""
          width={1536}
          height={1536}
          sizes="(max-width:767px) 15.625rem, (max-width:1199px) 34.5vw, 20.9375rem"
          preload
        />
      )}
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
