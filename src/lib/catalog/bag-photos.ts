import type { CalculatorConfig } from "@/lib/pricing/calculator";

const materials = ["transparent", "white", "metallic"] as const;
export function bagImage(
  valve: CalculatorConfig["valve"],
  color: CalculatorConfig["color"],
) {
  const shape = valve === "none" ? "without" : "with";
  const stem =
    color === "transparent"
      ? shape + "-flap"
      : (color === "white" ? "white-" : "silver-") + shape;
  return (
    "/images/calculator/" +
    stem +
    (color === "metallic" ? "-q80" : "") +
    ".webp"
  );
}

// The SVG scales its 500 × 540 viewBox uniformly; on phones its height is 11.25rem.
const photoSizes =
  "(max-width:767px) 7.04rem, (max-width:1199px) calc(33.8vw - 1.4rem), 21.1rem";
export const bagPhotoProps = {
  width: 338,
  height: 435,
  sizes: photoSizes,
  alt: "",
};
export const bagPhotoSources = materials.flatMap((material) =>
  (["none", "adhesive"] as const).map((valve) => bagImage(valve, material)),
);
