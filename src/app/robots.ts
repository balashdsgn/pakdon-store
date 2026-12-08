import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo/metadata";
export default function robots(): MetadataRoute.Robots {
  return {
    rules:
      process.env.NEXT_PUBLIC_DEMO === "true"
        ? { userAgent: "*", disallow: "/" }
        : {
            userAgent: "*",
            allow: "/",
            disallow: ["/api/", "/dev/", "/cart", "/order/", "/search"],
          },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
