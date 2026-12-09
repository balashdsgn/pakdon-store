"use client";
import { useContext } from "react";
import dynamic from "next/dynamic";
import { ProductBack } from "./ProductBack";
import { formatPack } from "@/lib/format/pack";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import type { ProductListItem } from "@/lib/api/types";
import {
  navigateBack,
  selectedProductPhoto,
  clearOpeningPhoto,
} from "@/lib/product-navigation";
import { Icon } from "@/components/ui";
import { ProductPhoto } from "./ProductPhoto";
import { typo } from "@/lib/format/typo";
const FullscreenGallery = dynamic(
  () =>
    import("./FullscreenGallery").then((module) => module.FullscreenGallery),
  { ssr: false },
);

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
    loop: true,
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
  const closeScreen = useContext(ProductBack);
  useEffect(() => {
    if (!api) return;
    const requested = selectedProductPhoto(item.variantId, item.images.length);
    api.scrollTo(requested, true);
    setIndex(requested);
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
      el.dataset.fits = String(
        el.getBoundingClientRect().height +
          head +
          parseFloat(style.fontSize) * 1.5 <=
          window.innerHeight,
      );
    };
    const res = new ResizeObserver(update);
    res.observe(el);
    if (el.parentElement) res.observe(el.parentElement);
    window.addEventListener("resize", update);
    update();
    return () => {
      res.disconnect();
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
    // The lightbox owns its transition independently of route navigation.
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
  const names: Record<string, string> = {
    "paket-vpp": "пакетов ВПП",
    "kurerskie-pakety": "курьерских пакетов",
    "vpp-plenka": "воздушно-пузырчатой плёнки",
    teploizolyaciya: "теплоизоляции ВПП",
    skotch: "скотча",
    stretch: "стрейч-плёнки",
    "zip-pakety": "зип-пакетов",
    "teplichnaya-plenka": "тепличной плёнки",
    "pakety-pvd": "пакетов ПВД",
    "pvd-plenka": "ПВД плёнки",
    "samokleyashchiesya-karmany": "самоклеящихся карманов",
    "vspenennyj-polietilen": "вспененного полиэтилена",
    korobki: "коробок",
    "pochtovye-pakety": "почтовых пакетов",
    termoetiketki: "термоэтикеток",
    doypak: "пакетов дой-пак",
    "termousadochnaya-plenka": "термоусадочной плёнки",
  };
  function back() {
    if (closeScreen) closeScreen();
    else navigateBack(router, `/catalog/${item.categoryId}`);
  }
  return (
    <div ref={gallery} className="gallery" data-gallery>
      <button type="button" className="desktop-product-back" onClick={back}>
        <Icon name="chevron" size={20} />
        {typo("Назад в каталог " + (names[item.categoryId] ?? ""))}
      </button>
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
                {n === 0 && (
                  <div className="gallery-product-heading">
                    <span role="heading" aria-level={1}>
                      {typo(item.shortName || item.name)}
                    </span>
                    <p>{formatPack(item)}</p>
                  </div>
                )}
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
            aria-label="Назад в каталог"
            onClick={back}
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
