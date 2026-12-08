"use client";
import useEmblaCarousel from "embla-carousel-react";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui";
import { ProductCard } from "./ProductCard";
import type { ProductListItem } from "@/lib/api/types";
export function ProductRail({
  title,
  products,
}: {
  title: string;
  products: ProductListItem[];
}) {
  const [ref, api] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
    slidesToScroll: "auto",
    dragFree: true,
  });
  const [ends, setEnds] = useState([false, true]);
  useEffect(() => {
    if (!api) return;
    const sync = () => setEnds([!api.canScrollPrev(), !api.canScrollNext()]);
    sync();
    api.on("select", sync).on("reInit", sync);
    return () => {
      api.off("select", sync).off("reInit", sync);
    };
  }, [api]);
  if (!products.length) return null;
  return (
    <section className="product-rail">
      <div className="rail-heading">
        <h2>{title}</h2>
        <div className="rail-nav">
          <button
            aria-label={"Назад · " + title}
            disabled={ends[0]}
            onClick={() => api?.scrollPrev()}
          >
            <Icon name="left" size={18} />
          </button>
          <button
            aria-label={"Далее · " + title}
            disabled={ends[1]}
            onClick={() => api?.scrollNext()}
          >
            <Icon name="right" size={18} />
          </button>
        </div>
      </div>
      <div className="rail-window" data-edge-ok="" ref={ref}>
        <div className="rail-track">
          {products.map((i) => (
            <div className="rail-slide" key={i.variantId}>
              <ProductCard item={i} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
