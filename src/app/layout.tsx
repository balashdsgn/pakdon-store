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
  // Allow the preloaded face a short head start to avoid rewrapping addresses.
  display: "fallback",
});
import { pageMeta, siteUrl } from "@/lib/seo/metadata";
import { JsonLd } from "@/lib/seo/JsonLd";
import { catalog } from "@/lib/api/catalog";
import { measuredPhotoReady } from "@/lib/measured-photo-ready";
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
  checkout,
  sheet,
}: {
  children: ReactNode;
  checkout?: ReactNode;
  sheet?: ReactNode;
}) {
  const c = await catalog.getContacts();
  return (
    <html lang="ru" className={onest.variable}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: measuredPhotoReady }} />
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
        <Shell checkout={checkout} sheet={sheet}>{children}</Shell>
      </body>
    </html>
  );
}
