"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { PhotoImage as Image } from "@/components/ui/PhotoImage";
import useEmblaCarousel from "embla-carousel-react";
import type { ProductListItem } from "@/lib/api/types";
import { Icon } from "@/components/ui/Icon";
import { ZoomPhoto } from "./ZoomPhoto";
export function FullscreenGallery({
  item,
  initial,
  onSelect,
  onClose,
}: {
  item: ProductListItem;
  initial: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}) {
  const [start] = useState(initial),
    [index, setIndex] = useState(initial),
    [zoomed, setZoomed] = useState(false),
    [closing, setClosing] = useState(false),
    zoom = useRef(false);
  const [viewport, api] = useEmblaCarousel({
    startIndex: start,
    loop: true,
    duration: 25,
    watchDrag: (_api, evt) =>
      !zoom.current && !("touches" in evt && evt.touches.length > 1),
  });
  const dialog = useRef<HTMLDialogElement>(null),
    strip = useRef<HTMLDivElement>(null),
    lastWheel = useRef(0),
    backdropTouch = useRef<{ x: number; y: number } | null>(null);
  const setZoom = useCallback((active: boolean) => {
    zoom.current = active;
    setZoomed(active);
  }, []);
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!api) return;
    function sync() {
      const n = api!.selectedScrollSnap();
      setIndex(n);
      setZoom(false);
      onSelect(n);
    }
    api.on("select", sync);
    return () => {
      api.off("select", sync);
    };
  }, [api, onSelect, setZoom]);
  useEffect(() => {
    const el = dialog.current;
    if (!el || !api) return;
    const wheel = (e: WheelEvent) => {
      if (
        e.ctrlKey ||
        zoom.current ||
        (e.target instanceof Element && e.target.closest(".lightbox-thumbs"))
      )
        return;
      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 3) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheel.current < 360) return;
      lastWheel.current = now;
      if (delta > 0) api.scrollNext();
      else api.scrollPrev();
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [api]);
  useEffect(() => {
    const list = strip.current,
      thumb = list?.children[index] as HTMLElement | undefined;
    if (!list || !thumb) return;
    list.scrollTo({
      left:
        thumb.offsetLeft -
        list.offsetLeft -
        (list.clientWidth - thumb.clientWidth) / 2,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [index]);
  function dismiss() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) onClose();
    else setClosing(true);
  }
  return createPortal(
    <dialog
      ref={dialog}
      className="lightbox"
      data-closing={closing}
      onAnimationEnd={(event) => {
        if (
          event.target === event.currentTarget &&
          event.animationName === "photo-dismiss"
        )
          onClose();
      }}
      aria-label="Фотографии товара"
      onClick={(e) => {
        if (
          !e.defaultPrevented &&
          e.target instanceof Element &&
          !e.target.closest("button, .lightbox-thumbs, .lightbox-top span")
        )
          dismiss();
      }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        backdropTouch.current =
          e.touches.length === 1 &&
          t &&
          e.target instanceof Element &&
          !e.target.closest("button, .lightbox-thumbs")
            ? { x: t.clientX, y: t.clientY }
            : null;
      }}
      onTouchCancel={() => {
        backdropTouch.current = null;
      }}
      onTouchEnd={(e) => {
        const start = backdropTouch.current,
          t = e.changedTouches[0];
        backdropTouch.current = null;
        if (
          start &&
          t &&
          t.clientY - start.y > 90 &&
          t.clientY - start.y > 1.6 * Math.abs(t.clientX - start.x)
        )
          dismiss();
      }}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          if (e.key === "ArrowLeft") api?.scrollPrev();
          else api?.scrollNext();
        }
      }}
    >
      <div className="lightbox-top">
        <span aria-live="polite" className="sr-only">
          {index + 1} / {item.images.length}
        </span>
        <button
          type="button"
          className="lightbox-control"
          aria-label="Закрыть"
          autoFocus
          onClick={dismiss}
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="lightbox-window" ref={viewport} data-zoomed={zoomed}>
        <div className="lightbox-track">
          {item.images.map((image, n) => (
            <div
              key={image.src}
              className="lightbox-slide"
              aria-hidden={n !== index}
            >
              <ZoomPhoto
                key={n === index ? "active" : "off"}
                item={item}
                index={n}
                active={n === index}
                near={
                  Math.abs(index - n) <= 1 ||
                  Math.abs(index - n) === item.images.length - 1
                }
                onZoom={setZoom}
                onDismiss={dismiss}
              />
            </div>
          ))}
        </div>
      </div>
      <button
        className="lightbox-control lightbox-prev"
        type="button"
        aria-label="Предыдущая фотография"
        disabled={item.images.length < 2}
        onClick={() => api?.scrollPrev()}
      >
        <Icon name="left" />
      </button>
      <button
        className="lightbox-control lightbox-next"
        type="button"
        aria-label="Следующая фотография"
        disabled={item.images.length < 2}
        onClick={() => api?.scrollNext()}
      >
        <Icon name="right" />
      </button>
      <div
        className="lightbox-thumbs"
        ref={strip}
        aria-label="Миниатюры фотографий"
      >
        {item.images.map((image, n) => (
          <button
            type="button"
            key={image.src}
            aria-label={`Перейти к фото ${n + 1}`}
            aria-pressed={index === n}
            onClick={() => api?.scrollTo(n)}
          >
            <Image
              src={image.src}
              alt=""
              width={72}
              height={72}
              sizes="5rem"
            />
          </button>
        ))}
      </div>
    </dialog>,
    document.body,
  );
}
