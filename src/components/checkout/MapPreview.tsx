import Image from "next/image";
export function MapPreview() {
  return (
    <Image
      fill
      unoptimized
      src="/images/checkout/map.webp"
      alt=""
      sizes="(max-width:767px) 100vw,36rem"
      className="ck-map-image"
    />
  );
}
