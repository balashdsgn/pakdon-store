import rawSchemas from "@/data/mock/measure-schemas.json";
import type {
  MeasureAxis,
  Measurements,
  ProductPresentation,
} from "@/lib/api/types";
import { formatNumber } from "@/lib/format";

interface Label {
  x: number;
  y: number;
  rotate: number;
  anchor: "start" | "middle";
  size: number;
}
export interface MeasureGuide {
  axis: MeasureAxis;
  kind: "dimension" | "leader" | "stamp" | "note";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: Label;
  elbowX?: number;
  labelOutside?: boolean;
  caption?: string;
  annotation?: {
    text?: string;
    source?: "areaM2";
    x: number;
    y: number;
    rotate: number;
    size: number;
  };
}
export const measureSchemas: Record<string, MeasureGuide[]> =
  rawSchemas as Record<string, MeasureGuide[]>;

/** A missing measurement omits its whole SVG group, including ticks, caption and leader. */
export function measureLabels(art?: string, measurements?: Measurements) {
  if (!art || !measurements) return [];
  return (measureSchemas[art] ?? []).flatMap((guide) => {
    const value = measurements[guide.axis];
    return value && /\d/.test(value) ? [{ guide, value }] : [];
  });
}
export function measureAnnotations(item: ProductPresentation) {
  return (measureSchemas[item.art ?? ""] ?? []).flatMap(({ annotation }) => {
    if (!annotation) return [];
    const area = item.packDetails?.areaM2;
    const text =
      annotation.text ?? (area ? `${formatNumber(area)} м²` : undefined);
    return text ? [{ ...annotation, text }] : [];
  });
}
