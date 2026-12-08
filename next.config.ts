import type { NextConfig } from "next";
const config: NextConfig = {
  output: "standalone",
  outputFileTracingIncludes: { "/*": ["./src/content/articles/**/*.mdx"] },
  poweredByHeader: false,
  env: { NEXT_PUBLIC_DEMO: process.env.NEXT_PUBLIC_DEMO ?? "true" },
  devIndicators: false,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    minimumCacheTTL: 86400,
  },
  async headers() {
    const dev = process.env.NODE_ENV === "development";
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "geolocation=(self), camera=(), microphone=()",
          },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline' " +
              (dev ? "'unsafe-eval' " : "") +
              "https://api-maps.yandex.ru https://*.maps.yandex.net; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https://*.maps.yandex.net https://*.yandex.ru; font-src 'self' data:; connect-src 'self' https://*.yandex.ru https://*.yandex.net " +
              (dev ? "ws://localhost:* ws://127.0.0.1:*" : "") +
              "; worker-src 'self' blob:",
          },
        ],
      },
    ];
  },
};
export default config;
