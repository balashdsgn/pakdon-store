import previews from "@/data/generated/placeholders.json";

type Preview = `data:image/webp;base64,${string}`;

export function blurFor(src: string): Preview | undefined {
  return (previews as Record<string, Preview>)[src];
}

// Two cards share the phone viewport; the desktop content has four fixed rem columns.
export const productCardSizes =
  "(max-width:767px) calc(50vw - 1.3125rem), (max-width:1199px) calc(33.34vw - 1.25rem), 15.7rem";
