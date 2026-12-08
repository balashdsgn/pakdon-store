import type { ImageAsset } from "../src/lib/api/types";
export interface GalleryPhoto {
  asset: ImageAsset;
  closeUp?: boolean;
  arts?: string[];
  articles?: string[];
}
export function gallery(
  row: { name: string; article: string; art: string },
  photos: GalleryPhoto[],
): ImageAsset[] {
  const render = (key: string, alt: string) => ({
    src: `/images/catalog/${key}.webp`,
    width: 716,
    height: 716,
    alt,
  });
  const selected = photos.filter(
    (photo) =>
      photo.articles?.includes(row.article) || photo.arts?.includes(row.art),
  );
  const unique = new Map(
    selected.map((photo) => [photo.asset.src, photo.asset]),
  );
  const images = [render(row.art, row.name), ...unique.values()];
  if (!selected.some((photo) => photo.closeUp))
    images.push(render(`${row.art}-detail`, `Фактура материала. ${row.name}`));
  return images;
}
