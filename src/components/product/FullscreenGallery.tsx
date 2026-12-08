"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import type { ImageAsset } from "@/lib/api/types";
import { Overlay, Icon } from "@/components/ui";
export function FullscreenGallery({
  images,
  initial,
  onClose,
}: {
  images: ImageAsset[];
  initial: number;
  onClose: () => void;
}) {
  const [ref, api] = useEmblaCarousel({
      startIndex: initial,
      loop: images.length > 1,
    }),
    [index, setIndex] = useState(initial),
    [zoom, setZoom] = useState(false);
  useEffect(() => {
    if (!api) return;
    const sync = () => {
      setIndex(api.selectedScrollSnap());
      setZoom(false);
    };
    api.on("select", sync);
    return () => {
      api.off("select", sync);
    };
  }, [api]);
  return (
    <Overlay open title="Фотографии товара" onClose={onClose} placement="full">
      <div className="viewer">
        <div className="viewer-window" ref={ref}>
          <div className="hero-track">
            {images.map((i) => (
              <button
                key={i.src}
                type="button"
                className={"viewer-slide " + (zoom ? "zoom" : "")}
                aria-label={zoom ? "Уменьшить фото" : "Увеличить фото"}
                aria-pressed={zoom}
                onClick={() => setZoom(!zoom)}
              >
                <Image
                  src={i.src}
                  alt={i.alt}
                  width={i.width}
                  height={i.height}
                  sizes="(max-width:767px) 95vw,40rem"
                />
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <button
            className="icon-btn"
            aria-label="Предыдущая фотография"
            onClick={() => api?.scrollPrev()}
          >
            <Icon name="left" />
          </button>
          {index + 1} / {images.length}
          <button
            className="icon-btn"
            aria-label="Следующая фотография"
            onClick={() => api?.scrollNext()}
          >
            <Icon name="right" />
          </button>
        </div>
      </div>
    </Overlay>
  );
}
