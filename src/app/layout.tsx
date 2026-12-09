import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "@/styles/storefront.css";
import { Shell } from "@/components/layout/Shell";
const onest = localFont({
  src: [
    { path: "./fonts/Medium.woff2", weight: "500" },
    { path: "./fonts/SemiBold.woff2", weight: "600" },
    { path: "./fonts/Bold.woff2", weight: "700" },
  ],
  variable: "--onest",
  display: "swap",
});
import { pageMeta, siteUrl } from "@/lib/seo/metadata";
import { JsonLd } from "@/lib/seo/JsonLd";
import { catalog } from "@/lib/api/catalog";
export const metadata: Metadata = {
  ...pageMeta(
    "Интернет-магазин упаковки",
    "Пакеты, плёнка и упаковка с заводов в Ростове-на-Дону и Краснодаре. Цены, фасовки и оформление заказа.",
    "/",
  ),
  metadataBase: new URL(siteUrl),
  title: {
    default: "ПолиАэрПак-Дон — упаковка от завода",
    template: "%s · ПолиАэрПак-Дон",
  },
  robots:
    process.env.NEXT_PUBLIC_DEMO === "true"
      ? { index: false, follow: false }
      : { index: true, follow: true },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ecf0f2",
};
export default async function Layout({
  children,
  sheet,
}: {
  children: ReactNode;
  sheet?: ReactNode;
}) {
  const c = await catalog.getContacts();
  return (
    <html lang="ru" className={onest.variable}>
      <head>
        <link
          rel="preload"
          as="image"
          href="/images/brand/preloader.webp"
          media="(prefers-reduced-motion: no-preference) and (scripting: enabled)"
        />
      </head>
      <body>
        <div id="brand-preloader" aria-hidden="true">
          <span />
        </div>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            name: c.company.name,
            taxID: c.company.inn,
            url: siteUrl,
            email: c.company.email,
            telephone: c.factories[0]?.phone,
            address: c.company.legalAddress,
          }}
        />
        <Shell sheet={sheet}>{children}</Shell>
      </body>
    </html>
  );
}
