import { PhotoImage as Image } from "@/components/ui/PhotoImage";
import type { ImageAsset, ProductPresentation } from "@/lib/api/types";
import {
  measureAnnotations,
  measureLabels,
  type MeasureGuide,
} from "@/lib/catalog/measurements";
import "@/data/generated/measured-previews.css";
import styles from "./MeasuredImage.module.css";

type Item = ProductPresentation & { images: ImageAsset[] };
interface Props {
  item: Item;
  sizes: string;
  priority?: boolean;
  className?: string;
  alt?: string;
}
function Dimension({ guide, value }: { guide: MeasureGuide; value: string }) {
  const { x1, y1, x2, y2, label } = guide;
  const length = Math.hypot(x2 - x1, y2 - y1);
  // Quantize the normal so WebKit and the server serialize the same SVG ticks.
  const nx = Number(((-(y2 - y1) / length) * 6.8).toFixed(2)),
    ny = Number((((x2 - x1) / length) * 6.8).toFixed(2));
  // Match the white break in Figma's dimensional rail. Vary its width with the selected value.
  const labelWidth =
    [...value].reduce(
      (total, char) =>
        total +
        (/\s/.test(char)
          ? 0.28
          : /[.,]/.test(char)
            ? 0.23
            : char === "м"
              ? 0.76
              : 0.58),
      0,
    ) *
      label.size +
    10;
  return (
    <g>
      <path
        d={`M${x1} ${y1}L${x2} ${y2} M${x1 - nx} ${y1 - ny}l${2 * nx} ${2 * ny} M${x2 - nx} ${y2 - ny}l${2 * nx} ${2 * ny}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
      />
      <g transform={`translate(${label.x} ${label.y}) rotate(${label.rotate})`}>
        <rect
          x={-labelWidth / 2}
          y={-label.size * 0.5}
          width={labelWidth}
          height={label.size * 1.04}
          rx="3"
          fill="white"
        />
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={label.size}
          transform="scale(1 .87)"
        >
          {value}
        </text>
      </g>
    </g>
  );
}
function Guide({ guide, value }: { guide: MeasureGuide; value: string }) {
  if (guide.kind === "dimension")
    return <Dimension guide={guide} value={value} />;
  const { x1, y1, x2, y2, label } = guide;
  const stamp = guide.kind === "stamp";
  return (
    <g>
      {guide.kind === "leader" && (
        <>
          <path
            d={`M${x1} ${y1}H${guide.elbowX ?? x2}L${x2} ${y2}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={x2} cy={y2} r="5.6" />
        </>
      )}
      <g
        transform={`translate(${label.x} ${label.y}) rotate(${label.rotate})${stamp ? " skewX(-23) scale(1 .7)" : ""}`}
        textAnchor={label.anchor}
      >
        <text dominantBaseline="central" fontSize={label.size}>
          {value}
        </text>
        {guide.caption && (
          <text
            y={guide.kind === "leader" ? 33 : stamp ? 42 : 27}
            dominantBaseline="central"
            fontWeight="500"
            fontSize={guide.kind === "leader" ? 21 : stamp ? 23 : 17}
          >
            {guide.caption}
          </text>
        )}
      </g>
    </g>
  );
}
export function MeasuredImage({
  item,
  sizes,
  priority = false,
  className,
  alt,
}: Props) {
  const image = item.images[0];
  if (!image) return null;
  const labels = measureLabels(item.art, item.measurements),
    annotations = measureAnnotations(item);
  const description = alt ?? image.alt;
  return (
    <span
      data-measured-frame={image.src}
      className={[styles.frame, className].filter(Boolean).join(" ")}
    >
      <Image
        className={styles.image}
        src={image.src}
        alt={
          description
            ? `${description}${labels.length ? `. ${labels.map(({ guide, value }) => `${axisNames[guide.axis]} ${value}`).join(", ")}` : ""}`
            : ""
        }
        width={image.width}
        height={image.height}
        sizes={sizes}
        preload={priority}
      />
      {(labels.length > 0 || annotations.length > 0) && (
        <svg
          className={styles.overlay}
          viewBox="0 0 716 716"
          aria-hidden="true"
          focusable="false"
          fill="currentColor"
          fontWeight="600"
        >
          {labels.map(({ guide, value }) => (
            <Guide key={guide.axis} guide={guide} value={value} />
          ))}
          {annotations.map((a) => (
            <text
              key={a.text}
              transform={`translate(${a.x} ${a.y}) rotate(${a.rotate}) scale(1 .73)`}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={a.size}
            >
              {a.text}
            </text>
          ))}
        </svg>
      )}
    </span>
  );
}
const axisNames = {
  width: "Ширина",
  length: "Длина",
  winding: "Намотка",
  mass: "Масса",
  thickness: "Толщина",
  flap: "Клапан",
};
