import { getImageProps } from "next/image";

type WarmPhoto = { src: string; width: number; height: number; sizes: string };

// The release warmer scans responsive sources in the server document. Content
// inside a template stays inert in the browser, including its preload scanner.
export function WarmPhotoTemplate({ photos }: { photos: WarmPhoto[] }) {
  if (!photos.length) return null;
  const sources = photos
    .map((photo) => {
      const { props } = getImageProps({ ...photo, alt: "" });
      const srcSet = (props.srcSet || props.src)
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
      return `<source srcset="${srcSet}">`;
    })
    .join("");
  return (
    <template
      data-warm-photos=""
      dangerouslySetInnerHTML={{ __html: sources }}
    />
  );
}
