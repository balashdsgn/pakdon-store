"use client";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  ViewTransition,
} from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import {
  subscribeToCard,
  isMorphSource,
  rememberProductOrigin,
} from "@/lib/product-navigation";
import useEmblaCarousel from "embla-carousel-react";
import Link from "next/link";
import Image from "next/image";
import type { ProductListItem } from "@/lib/api/types";
import { toCartLine } from "@/lib/pricing/cart-line";
import { formatPack, formatPriceUnit } from "@/lib/format/pack";
import { money } from "@/lib/money";
import { Icon } from "@/components/ui";
import { MeasuredImage } from "./MeasuredImage";
import { AddToCart } from "./AddToCart";
export const badges = { hit: "Хит", new: "Новинка", sale: "Скидка" };
const sizes = "(max-width:767px) 46vw,(max-width:1199px) 32vw,18vw";
export function ProductCard({
  item,
  priority = false,
  scope = "grid",
}: {
  item: ProductListItem;
  priority?: boolean;
  scope?: string;
}) {
  const router = useRouter(),
    active = useSyncExternalStore(
      subscribeToCard,
      () => isMorphSource(item.variantId, scope),
      () => false,
    );
  const [ref, api] = useEmblaCarousel({
    loop: false,
    align: "start",
    containScroll: "trimSnaps",
    duration: 24,
    watchFocus: false,
  });
  const [photo, setPhoto] = useState(0),
    pack = formatPack(item);
  useEffect(() => {
    if (!api) return;
    const sync = () => setPhoto(api.selectedScrollSnap());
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
      onPointerDown={(e) => {
        if ((e.target as Element).closest("a")) router.prefetch(item.href);
      }}
      onClickCapture={(e) => {
        if (
          e.button === 0 &&
          !e.metaKey &&
          !e.ctrlKey &&
          !e.shiftKey &&
          (e.target as Element).closest("a")
        )
          flushSync(() =>
            rememberProductOrigin(item.href, item.variantId, scope, photo),
          );
      }}
    >
      <ViewTransition
        name={active ? "product-" + item.variantId : undefined}
        share="morph"
        default="none"
      >
        <div
          className="card-picture"
          data-gallery=""
          data-photo-slider=""
          ref={ref}
          onPointerMove={(e) => {
            if (!api || e.pointerType !== "mouse" || e.buttons) return;
            const b = e.currentTarget.getBoundingClientRect();
            const i = Math.min(
              item.images.length - 1,
              Math.max(
                0,
                Math.floor(
                  ((e.clientX - b.left) / b.width) * item.images.length,
                ),
              ),
            );
            if (i !== api.selectedScrollSnap()) api.scrollTo(i, true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") api?.scrollTo(0, true);
          }}
        >
          <div className="card-photo-track">
            {item.images.map((image, index) => (
              <div className="card-photo-slide" key={image.src}>
                {index === 0 ? (
                  <MeasuredImage
                    item={item}
                    sizes={sizes}
                    priority={priority}
                  />
                ) : (
                  <Image
                    draggable={false}
                    src={image.src}
                    alt={image.alt}
                    fill
                    sizes={sizes}
                    loading="lazy"
                  />
                )}
                <Link
                  className="photo-link"
                  draggable={false}
                  tabIndex={-1}
                  aria-label={item.name}
                  href={item.href}
                  transitionTypes={["nav-forward"]}
                />
              </div>
            ))}
          </div>
          {item.badges[0] && (
            <span className="badge">
              {item.badges[0] === "hit" && <Icon name="fire" size={16} />}{" "}
              {badges[item.badges[0]]}
            </span>
          )}
        </div>
      </ViewTransition>
      <div className="card-body">
        <div className="photo-dots" role="group" aria-label="Фотографии товара">
          {item.images.map((image, i) => (
            <button
              type="button"
              className={photo === i ? "on" : ""}
              key={image.src}
              aria-pressed={photo === i}
              aria-label={"Фото " + (i + 1)}
              onClick={() => api?.scrollTo(i)}
            />
          ))}
        </div>
        <h3>
          <Link
            transitionTypes={["nav-forward"]}
            href={item.href}
            title={item.name}
          >
            {item.shortName || item.name}
          </Link>
        </h3>
        <div className="card-price">
          <b>{money(item.pricePerUnit)}</b>
          <small>/ {formatPriceUnit(item.unit)}</small>
          {item.oldPricePerUnit && <del>{money(item.oldPricePerUnit)}</del>}
        </div>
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
