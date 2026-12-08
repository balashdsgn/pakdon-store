"use client";
import { ViewTransition } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import type { ProductListItem } from "@/lib/api/types";
import {
  navigateBackWithMorph,
  selectedProductPhoto,
  clearOpeningPhoto,
} from "@/lib/product-navigation";
import { Icon } from "@/components/ui";
import { badges } from "@/components/catalog/ProductCard";
import { ProductPhoto } from "./ProductPhoto";
import { FullscreenGallery } from "./FullscreenGallery";

function transition(update: () => void) {
  if (
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    update();
    return;
  }
  return document.startViewTransition(() => flushSync(update));
}
export function ProductGallery({
  item,
  share,
}: {
  item: ProductListItem;
  share: () => void;
}) {
  const [initialPhoto] = useState(() =>
    selectedProductPhoto(item.variantId, item.images.length),
  );
  const [viewport, api] = useEmblaCarousel({
    loop: false,
    align: "start",
    duration: 25,
    startIndex: initialPhoto,
  });
  const [index, setIndex] = useState(initialPhoto),
    [full, setFull] = useState(false),
    [morph, setMorph] = useState(false);
  const gallery = useRef<HTMLDivElement>(null),
    thumbs = useRef<HTMLDivElement>(null),
    panel = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (!api) return;
    const requested = selectedProductPhoto(item.variantId, item.images.length);
    if (requested > 0) {
      api.scrollTo(requested, true);
      setIndex(requested);
    }
    clearOpeningPhoto();
  }, [api, item.variantId, item.images.length]);
  useEffect(() => {
    if (!api) return;
    const sync = () => setIndex(api.selectedScrollSnap());
    api.on("select", sync).on("reInit", sync);
    return () => {
      api.off("select", sync).off("reInit", sync);
    };
  }, [api]);
  useEffect(() => {
    const list = thumbs.current,
      el = list?.children[index] as HTMLElement | undefined;
    if (!list || !el) return;
    const rect = list.getBoundingClientRect(),
      selected = el.getBoundingClientRect();
    const left =
      selected.left < rect.left
        ? selected.left - rect.left
        : selected.right > rect.right
          ? selected.right - rect.right
          : 0;
    const top =
      selected.top < rect.top
        ? selected.top - rect.top
        : selected.bottom > rect.bottom
          ? selected.bottom - rect.bottom
          : 0;
    if (left || top)
      list.scrollBy({
        top,
        left,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }, [index]);
  useEffect(() => {
    const el = gallery.current;
    if (!el) return;
    const update = () => {
      const style = getComputedStyle(el);
      const head =
        document
          .querySelector<HTMLElement>(".site-head")
          ?.getBoundingClientRect().bottom ?? 0;
      const strip =
        document
          .querySelector<HTMLElement>(".product-sticky")
          ?.getBoundingClientRect().height ?? 0;
      el.dataset.fits = String(
        el.getBoundingClientRect().height +
          head +
          strip +
          parseFloat(style.fontSize) * 1.5 <=
          window.innerHeight,
      );
    };
    const res = new ResizeObserver(update);
    res.observe(el);
    if (el.parentElement) res.observe(el.parentElement);
    const parent = el.closest(".product-page");
    const watch = new MutationObserver(update);
    if (parent)
      watch.observe(parent, {
        attributes: true,
        attributeFilter: ["data-strip"],
      });
    window.addEventListener("resize", update);
    update();
    return () => {
      res.disconnect();
      watch.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  const go = useCallback(
    (n: number) => {
      api?.scrollTo(n, true);
      setIndex(n);
    },
    [api],
  );
  const open = () => {
    // Name only the active image while changing the lightbox. Inter-page navigation owns product-image.
    flushSync(() => setMorph(true));
    transition(() => setFull(true));
  };
  const close = () => {
    const closing = transition(() => {
      setFull(false);
      requestAnimationFrame(() =>
        panel.current
          ?.querySelector<HTMLButtonElement>(`[data-index="${index}"]`)
          ?.focus({ preventScroll: true }),
      );
    });
    const cleanup = () => setMorph(false);
    if (closing) closing.finished.then(cleanup, cleanup);
    else requestAnimationFrame(cleanup);
  };
  return (
    <div ref={gallery} className="gallery" data-gallery>
      <div className="thumbs" ref={thumbs} aria-label="Миниатюры товара">
        {item.images.map((image, n) => (
          <button
            type="button"
            key={image.src}
            aria-label={`Фото ${n + 1}`}
            aria-pressed={n === index}
            onClick={() => api?.scrollTo(n)}
          >
            <Image src={image.src} alt="" width={80} height={80} sizes="5rem" />
          </button>
        ))}
      </div>
      <div className="main-photo" ref={panel}>
        <div className="product-gallery-window" ref={viewport}>
          <div className="product-gallery-track">
            {item.images.map((image, n) => (
              <div
                className="product-gallery-slide"
                key={image.src}
                aria-hidden={n !== index}
              >
                <ViewTransition
                  name={
                    n === index && !full
                      ? "product-" + item.variantId
                      : undefined
                  }
                  share="morph"
                  default="none"
                >
                  <span
                    className="product-photo-surface"
                    data-product-photo={
                      n === index && !full ? item.variantId : undefined
                    }
                    style={{
                      viewTransitionName:
                        n === index && morph && !full
                          ? "lightbox-photo"
                          : undefined,
                    }}
                  >
                    <ProductPhoto
                      item={item}
                      index={n}
                      sizes="(max-width:767px) 94vw,(max-width:1199px) 44vw,31vw"
                      priority={n === 0}
                    />
                  </span>
                </ViewTransition>
                <button
                  type="button"
                  className="photo-open"
                  data-index={n}
                  tabIndex={n === index ? 0 : -1}
                  aria-label="Открыть фотографии товара"
                  onClick={(e) => {
                    if (!e.defaultPrevented) open();
                  }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="photo-tools">
          <button
            type="button"
            className="icon-btn"
            aria-label="Назад в каталог"
            onClick={() => {
              navigateBackWithMorph(router, `/catalog/${item.categoryId}`);
            }}
          >
            <Icon name="left" />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Поделиться"
            onClick={share}
          >
            <Icon name="share" />
          </button>
        </div>
        {index === 0 && (
          <div className="product-photo-badges">
            {item.badges.map((b) => (
              <span className={`badge ${b}`} key={b}>
                {b === "hit" && <Icon name="fire" size={14} />} {badges[b]}
              </span>
            ))}
          </div>
        )}
      </div>
      {full && (
        <FullscreenGallery
          item={item}
          initial={index}
          onSelect={go}
          onClose={close}
        />
      )}
    </div>
  );
}
