import { PhotoImage as Image } from "@/components/ui/PhotoImage";
import { MeasuredImage } from "@/components/catalog/MeasuredImage";
import type { ProductListItem } from "@/lib/api/types";
export function ProductPhoto({
  item,
  index,
  sizes,
  eager = false,
  priority = false,
}: {
  item: ProductListItem;
  index: number;
  sizes: string;
  eager?: boolean;
  priority?: boolean;
}) {
  const photo = item.images[index];
  if (!photo) return null;
  if (index === 0)
    return <MeasuredImage item={item} sizes={sizes} priority={priority} />;
  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      width={photo.width}
      height={photo.height}
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
    />
  );
}
