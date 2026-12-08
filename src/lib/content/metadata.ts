import type { Metadata } from "next";

export function editorialMetadata(
  title: string,
  description: string,
  route: string,
  image?: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: route },
    openGraph: {
      type: "website",
      title,
      description,
      url: route,
      ...(image ? { images: [image] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export function absoluteUrl(route: string): string {
  return new URL(
    route,
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ).toString();
}
