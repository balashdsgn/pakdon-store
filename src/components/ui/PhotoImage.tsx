"use client";
import Image, { type ImageProps } from "next/image";
import styles from "./PhotoImage.module.css";
import { blurFor } from "@/lib/image-preview";

function checkCache(image: HTMLImageElement | null) {
  if (image?.complete && image.naturalWidth) {
    image.dataset.photoReady = "cached";
  }
}

/** A cached photo is painted immediately. Only a genuinely new decode animates. */
export function PhotoImage({
  src,
  alt,
  className,
  compactPreview = false,
  onLoad,
  onAnimationEnd,
  ...props
}: Omit<ImageProps, "src"> & { src: string; compactPreview?: boolean }) {
  const preview = blurFor(src);
  // Offscreen rows reuse their 16px WebP directly, avoiding a repeated SVG filter
  // in the document. Their interactive cards mount well before entering view.
  const placeholder = compactPreview ? preview : preview && "blur";
  return (
    <Image
      {...props}
      key={src}
      src={src}
      alt={alt}
      className={[styles.photo, className].filter(Boolean).join(" ")}
      ref={checkCache}
      placeholder={placeholder ?? "empty"}
      blurDataURL={preview}
      data-shop-photo=""
      onLoad={(event) => {
        const image = event.currentTarget;
        const fresh = image.dataset.photoReady !== "cached";
        image.dataset.photoReady = fresh ? "fresh" : "cached";
        if (
          fresh &&
          preview &&
          image.parentElement?.hasAttribute("data-measured-frame") &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          image.parentElement.style.setProperty(
            "--frame-preview",
            `url("${preview}")`,
          );
        }
        onLoad?.(event);
      }}
      onAnimationEnd={(event) => {
        event.currentTarget.parentElement?.style.removeProperty(
          "--frame-preview",
        );
        onAnimationEnd?.(event);
      }}
    />
  );
}
