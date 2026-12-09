// Image and label frames from Figma 437:54121 (phone) and 437:55348 (desktop).
type Frame = readonly [left: number, top: number, width: number, height: number, labelWidth: number];
interface Placement {
  phone: Frame;
  desktop: Frame;
  image?: string;
  rotated?: boolean;
}

export const storefrontPlacements: Record<string, Placement> = {
  "all": { phone: [16, 18, 64, 59, 48], desktop: [23, 22, 80, 73, 64] },
  "vpp-plenka": { phone: [76, 18, 64, 78, 97], desktop: [114, 23, 88, 108, 97] },
  "kurerskie-pakety": { phone: [76, 18, 64, 78, 69], desktop: [113, 22, 88, 108, 101] },
  "zip-pakety": { phone: [72, 18, 64, 59, 104], desktop: [118, 27, 82, 75, 164] },
  "teplichnaya-plenka": { phone: [72, 18, 64, 78, 60], desktop: [115, 24, 88, 107, 91] },
  "teploizolyaciya": { phone: [79, 22, 58, 70, 104], desktop: [116, 30, 80, 96, 164] },
  "korobki": { phone: [24, 27, 64, 43, 49], desktop: [21, 35, 94, 63, 66], image: "/images/storefront-tiles/korobki.webp" },
  "pochtovye-pakety": { phone: [72, 18, 64, 78, 56], desktop: [117, 24, 80, 98, 80], image: "/images/storefront-tiles/pochtovye-pakety.webp" },
  "termoetiketki": { phone: [72, 21, 64, 58, 104], desktop: [113, 27, 86, 78, 164], image: "/images/storefront-tiles/termoetiketki.webp" },
  "paket-vpp": { phone: [76, 18, 64, 78, 49], desktop: [117, 26, 86, 104, 93] },
  "pakety-pvd": { phone: [72, 18, 64, 59, 45], desktop: [107, 26, 99, 90, 93] },
  "pvd-plenka": { phone: [77, 17, 63, 94, 45], desktop: [110, 23, 88, 132, 90] },
  "samokleyashchiesya-karmany": { phone: [75, 18, 85, 78, 104], desktop: [112, 27, 93, 86, 128], rotated: true },
  "skotch": { phone: [22, 35, 55, 41, 50], desktop: [27, 46, 67, 49, 64] },
  "vspenennyj-polietilen": { phone: [63, 18, 87, 96, 104], desktop: [104, 29, 101, 112, 164] },
  "stretch": { phone: [73, 13, 63, 119, 82], desktop: [117, 23, 79, 149, 109] },
  "doypak": { phone: [24, 18, 64, 59, 48], desktop: [29, 29, 80, 73, 64], image: "/images/storefront-tiles/doypak.webp" },
  "termousadochnaya-plenka": { phone: [76, 18, 64, 78, 104], desktop: [118, 23, 80, 98, 164], image: "/images/storefront-tiles/termousadochnaya-plenka.webp" },
};

export function frameProperties(size: "phone" | "desktop", frame: Frame) {
  const [left, top, width, height, labelWidth] = frame.map((px) => px / 16 + "rem");
  return {
    [`--${size}-art-inset`]: `${top} auto auto ${left}`,
    [`--${size}-art-width`]: width,
    [`--${size}-art-height`]: height,
    [`--${size}-label-width`]: labelWidth,
  };
}
