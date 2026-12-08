import type { NextConfig } from "next";
const config: NextConfig = {
  output: "standalone",
  outputFileTracingIncludes: { "/*": ["./src/content/articles/**/*.mdx"] },
  poweredByHeader: false,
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
    minimumCacheTTL: 86400,
  },
  async headers() {
    return [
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
