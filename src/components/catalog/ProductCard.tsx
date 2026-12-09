"use client";
import { useEffect, useState } from "react";
import { rememberProductOrigin } from "@/lib/product-navigation";
import useEmblaCarousel from "embla-carousel-react";
import Link from "@/components/ui/StoreLink";
import { PhotoImage as Image } from "@/components/ui/PhotoImage";
import type { ProductListItem } from "@/lib/api/types";
import { toCartLine } from "@/lib/pricing/cart-line";
import { formatPack, formatPriceUnit } from "@/lib/format/pack";
import { Price } from "@/components/ui/Price";
import { blurFor, productCardSizes } from "@/lib/image-preview";
import { Dots } from "@/components/ui/Dots";
import { MeasuredImage } from "./MeasuredImage";
import { AddToCart } from "./AddToCart";
import { typo } from "@/lib/format/typo";
export const badges = { hit: "Хит", new: "Новинка", sale: "Скидка" };
export function ProductCard({
  item,
  priority = false,
  scope = "grid",
}: {
  item: ProductListItem;
  priority?: boolean;
  scope?: string;
}) {
  const [ref, api] = useEmblaCarousel({
    loop: true,
    align: "start",
    containScroll: "trimSnaps",
    duration: 24,
    watchFocus: false,
  });
  const [photo, setPhoto] = useState(0),
    pack = formatPack(item);
  const [loadedThrough, setLoadedThrough] = useState(0);
  const prepareSecond = () => setLoadedThrough((n) => Math.max(n, 1));
  useEffect(() => {
    if (!api) return;
    const sync = () => {
      const current = api.selectedScrollSnap();
      setPhoto(current);
      if (current > 0) setLoadedThrough((n) => Math.max(n, current + 1));
    };
    api.on("select", sync);
    sync();
    return () => {
      api.off("select", sync);
    };
  }, [api]);
  return (
    <article
      className="product-card"
      data-card={item.variantId}
      data-scope={scope}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") prepareSecond();
      }}
      onFocusCapture={prepareSecond}
      onTouchStart={prepareSecond}
      onClickCapture={(e) => {
        if (
          e.button === 0 &&
          !e.metaKey &&
          !e.ctrlKey &&
          !e.shiftKey &&
          (e.target as Element).closest("a")
        )
          rememberProductOrigin(item.href, item.variantId, photo);
      }}
    >
      <div
        className="card-picture"
        data-gallery=""
        onPointerDown={prepareSecond}
        data-photo-slider=""
        ref={ref}
        onPointerMove={(e) => {
          if (
            !api ||
            e.pointerType !== "mouse" ||
            e.buttons ||
            !matchMedia("(hover: hover) and (pointer: fine)").matches
          )
            return;
          const b = e.currentTarget.getBoundingClientRect();
          const i = Math.min(
            item.images.length - 1,
            Math.max(
              0,
              Math.floor(((e.clientX - b.left) / b.width) * item.images.length),
            ),
          );
          if (i !== api.selectedScrollSnap()) api.scrollTo(i, true);
        }}
        onPointerLeave={(e) => {
          if (
            e.pointerType === "mouse" &&
            matchMedia("(hover: hover) and (pointer: fine)").matches
          )
            api?.scrollTo(0, true);
        }}
      >
        <div className="card-photo-track">
          {item.images.map((image, index) => (
            <div
              className="card-photo-slide"
              key={image.src}
              style={loadedThrough > 0 && index > 0 && blurFor(image.src)
                ? { backgroundImage: `url("${blurFor(image.src)}")` }
                : undefined}
            >
              {index === 0 ? (
                <MeasuredImage item={item} sizes={productCardSizes} priority={priority} />
              ) : index <= loadedThrough ? (
                <Image
                  draggable={false}
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes={productCardSizes}
                  loading="eager"
                  fetchPriority="low"
                />
              ) : null}
              <Link
                intent
                className="photo-link"
                draggable={false}
                tabIndex={-1}
                aria-label={item.name}
                href={item.href}
                scroll={false}
                transitionTypes={["nav-forward"]}
              />
            </div>
          ))}
        </div>
        {item.badges[0] && (
          <span className="badge">{badges[item.badges[0]]}</span>
        )}
      </div>
      <div className="card-body">
        <Dots
          disabled={!api}
          count={item.images.length}
          active={photo}
          label="Фото"
          className="photo-dots"
          onSelect={(index) => api?.scrollTo(index)}
        />
        <h3>
          <Link
                intent
            scroll={false}
            transitionTypes={["nav-forward"]}
            href={item.href}
            title={item.name}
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
        {pack && <p className="card-pack">{pack}</p>}
        <AddToCart
          line={toCartLine(item)}
          available={item.inStock}
          label={item.packUnitLabel}
        />
      </div>
    </article>
  );
}
