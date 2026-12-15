"use client";
import { getImageProps } from "next/image";
import { PhotoImage } from "@/components/ui/PhotoImage";
import * as m from "motion/react-m";
import { AnimatePresence, useReducedMotion } from "motion/react";
import type { CalculatorConfig } from "@/lib/pricing/calculator";

import {
  bagPhotoProps,
  bagPhotoSources,
  bagImage,
} from "@/lib/catalog/bag-photos";
const warmed = new Set<string>();

export function warmBagPhotos(current: string) {
  for (const src of bagPhotoSources) {
    if (src === current || warmed.has(src)) continue;
    warmed.add(src);
    const { props } = getImageProps({ ...bagPhotoProps, src });
    const photo = new window.Image();
    photo.fetchPriority = "low";
    photo.sizes = props.sizes ?? bagPhotoProps.sizes;
    photo.srcset = props.srcSet ?? "";
    photo.src = props.src;
  }
}

function Measure({ value, position }: { value: string; position: string }) {
  const reduced = useReducedMotion();
  return (
    <g
      transform={position}
      className="bag-measure"
      textAnchor="middle"
      fill="currentColor"
    >
      <AnimatePresence initial={false}>
        <m.text
          key={value}
          x={0}
          y={0}
          fontSize={30}
          dominantBaseline="middle"
          initial={{ opacity: 0, y: reduced ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduced ? 0 : -8 }}
          transition={{ duration: reduced ? 0 : 0.15 }}
        >
          {value} см
        </m.text>
      </AnimatePresence>
    </g>
  );
}

export function BagIllustration({
  width,
  length,
  valve,
  color,
}: Pick<CalculatorConfig, "width" | "length" | "valve" | "color">) {
  const label = (n: number) =>
    Number.isFinite(n) && n >= 5 && n <= 150 ? n.toLocaleString("ru-RU") : "—";
  const w = label(width),
    l = label(length),
    flap = valve !== "none";
  return (
    <div
      className="bag-illustration"
      role="img"
      aria-label={
        "Пакет ВПП. Ширина " +
        w +
        " см, длина " +
        l +
        " см. " +
        (flap ? "С клапаном и клеевым слоем." : "Без клапана.")
      }
    >
      <svg
        viewBox="0 0 500 517"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        focusable="false"
      >
        <foreignObject x="106" y="6" width="340" height="432">
          <PhotoImage
            {...bagPhotoProps}
            src={bagImage(valve, color)}
            alt=""
            loading="lazy"
            className="bag-photo"
          />
        </foreignObject>
        <text
          className="bag-liner"
          data-visible={flap}
          textAnchor="middle"
          x="269"
          y="53"
          fontSize="16"
          fill="currentColor"
        >
          Клеевой слой
        </text>
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <path d="M66 106H84 M75 106V436 M66 436H84" />
          <path d="M113 452V472 M113 462H438 M438 452V472" />
        </g>
        <Measure value={l} position="translate(48 271) rotate(90)" />
        <Measure value={w} position="translate(276 497)" />
      </svg>
    </div>
  );
}
