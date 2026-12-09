import type { NextConfig } from "next";
const config: NextConfig = {
  output: "standalone",
  outputFileTracingIncludes: { "/*": ["./src/content/articles/**/*.mdx"] },
  poweredByHeader: false,
  // The PDP proxy handles HTML only. Keep the Flight headers on client navigation.
  skipProxyUrlNormalize: true,
  experimental: { proxyClientMaxBodySize: 32 * 1024 + 1 },
  env: { NEXT_PUBLIC_DEMO: process.env.NEXT_PUBLIC_DEMO ?? "true" },
  devIndicators: false,
  images: {
    localPatterns: [
      { pathname: "/images/**" },
      { pathname: "/_next/static/media/**", search: "" },
    ],
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    deviceSizes: [640, 828, 1080, 1200, 1920],
    imageSizes: [96, 160, 256, 384],
    minimumCacheTTL: 2592000,
  },
  async headers() {
    return [
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/docs/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
      {
        source: "/:path*",
        headers: [
          ...((process.env.NEXT_PUBLIC_DEMO ?? "true") === "true"
            ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
            : []),
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "geolocation=(self), camera=(), microphone=()",
          },
        ],
      },
    ];
  },
};
export default config;
