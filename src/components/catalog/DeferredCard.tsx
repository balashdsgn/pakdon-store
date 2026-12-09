"use client";
import { useEffect, useRef, useState } from "react";
import { PhotoImage as Image } from "@/components/ui/PhotoImage";
import { productCardSizes } from "@/lib/image-preview";
import Link from "@/components/ui/StoreLink";
import type { ProductListItem } from "@/lib/api/types";
import { formatPack, formatPriceUnit } from "@/lib/format/pack";
import { typo } from "@/lib/format/typo";
import { Price } from "@/components/ui/Price";
import { ProductCard } from "./ProductCard";

// Keep every product link and its place in the grid in the server document.
// Install carousels, measurements and steppers before their row enters view.
export function DeferredCard({ item }: { item: ProductListItem }) {
  const node = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = node.current;
    if (!el || near) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setNear(true);
        }
      },
      { rootMargin: "1000px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [near]);
  if (near) return <ProductCard item={item} />;
  const photo = item.images[0];
  return (
    <article
      className="product-card"
      ref={node}
      data-card={item.variantId}
      data-scope="grid"
    >
      <div className="card-picture">
        {photo && (
          <Image
            compactPreview
            src={photo.src}
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            loading="lazy"
            sizes={productCardSizes}
          />
        )}
      </div>
      <div className="card-body">
        <h3>
          <Link
            intent
            href={item.href}
            scroll={false}
            transitionTypes={["nav-forward"]}
          >
            {typo(item.shortName || item.name)}
          </Link>
        </h3>
        <Price
          value={item.pricePerUnit}
          old={item.oldPricePerUnit}
          unit={formatPriceUnit(item.unit)}
          className="card-price"
        />
        <p className="card-pack">{formatPack(item)}</p>
        <span className="buy-action" aria-hidden="true" />
      </div>
    </article>
  );
}
