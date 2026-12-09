import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cartMapHint } from "./cart-map-hint";
import { measuredPhotoReady } from "../measured-photo-ready";

const api = "https://api-maps.yandex.ru";
const mapConnections = [
  api,
  "https://tiles.api-maps.yandex.ru",
  "https://core-renderer-tiles.maps.yandex.net",
  "https://core-renderer-tiles-browsers.maps.yandex.net",
].join(" ");
const inlineHints = [cartMapHint, measuredPhotoReady].map(
  (script) =>
    "'sha256-" + createHash("sha256").update(script).digest("base64") + "'",
);
async function loadManifest() {
  const file = await readFile(
    path.join(process.cwd(), ".next/server/csp-hashes.json"),
    "utf8",
  );
  const {
    pages,
    runtimePatterns,
    renderKey,
  }: {
    pages: Record<string, string[]>;
    runtimePatterns: string[];
    renderKey: string;
  } = JSON.parse(file);
  return {
    pages,
    renderKey,
    runtimeRoutes: runtimePatterns.map((pattern) => new RegExp(pattern)),
  };
}
let manifest: ReturnType<typeof loadManifest> | undefined;

export async function productRenderKey() {
  manifest ??= loadManifest();
  return (await manifest).renderKey;
}
// A deployed mock catalog is immutable. Unknown family and category slugs use
// the same prerendered 404 document (and hashes) as any other absent route.
export async function missingCatalogPage(pathname: string) {
  if (
    process.env.NODE_ENV !== "production" ||
    process.env.DATA_SOURCE === "http"
  )
    return false;
  const match = /^\/(product|catalog)\/[^/]+\/?$/.exec(pathname);
  if (!match) return false;
  manifest ??= loadManifest();
  const { pages } = await manifest;
  const path = pathname.replace(/\/$/, "");
  return (
    !pages[path] &&
    Object.keys(pages).some((key) => key.startsWith(`/${match[1]}/`))
  );
}
export async function pagePolicy(pathname: string, development: boolean) {
  let staticHashes: string[] | undefined;
  let errorHashes: string[] = [];
  if (!development) {
    manifest ??= loadManifest();
    const { pages, runtimeRoutes } = await manifest;
    const route = pathname.replace(/\/$/, "") || "/";
    staticHashes = pages[route];
    // Families introduced by the HTTP backend after build are also ISR pages.
    // Their static bootstrap is identical; productDocument signs changed data
    // records against the actual cached response, independent of caller cookies.
    if (
      !staticHashes &&
      /^\/product\/[^/]+$/.test(route) &&
      process.env.DATA_SOURCE === "http"
    ) {
      const knownProduct = Object.keys(pages).find((key) =>
        key.startsWith("/product/"),
      );
      staticHashes = [
        ...(pages[knownProduct ?? "/_global-error"] ?? []),
        ...inlineHints,
      ];
    }
    if (
      !staticHashes &&
      !runtimeRoutes.some((pattern) => pattern.test(route))
    ) {
      staticHashes = pages["/_not-found"];
    }
    errorHashes = [
      ...(pages["/_not-found"] ?? []),
      ...(pages["/_global-error"] ?? []),
    ];
  }
  const nonce = staticHashes ? undefined : randomBytes(18).toString("base64");
  const scripts = staticHashes
    ? [...staticHashes, api, "https://yastatic.net"]
    : [
        "'nonce-" + nonce + "'",
        "'strict-dynamic'",
        ...inlineHints,
        ...errorHashes,
        api,
      ];
  if (development) scripts.push("'unsafe-eval'");
  const connect = development
    ? mapConnections + " ws://localhost:* ws://127.0.0.1:*"
    : mapConnections;
  const value = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self' " + [...new Set(scripts)].join(" "),
    "style-src 'self' 'unsafe-inline' " + api + " https://yastatic.net",
    "img-src 'self' blob: data: " + mapConnections + " https://yastatic.net",
    "font-src 'self' data:",
    "connect-src 'self' " + connect,
    "worker-src 'self' blob: " + api + " https://yastatic.net",
  ].join("; ");
  return { nonce, value };
}
