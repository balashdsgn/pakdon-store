import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cartMapHint } from "./cart-map-hint";

const api = "https://api-maps.yandex.ru";
const mapConnections = [
  api,
  "https://tiles.api-maps.yandex.ru",
  "https://core-renderer-tiles.maps.yandex.net",
  "https://core-renderer-tiles-browsers.maps.yandex.net",
].join(" ");
const hintHash =
  "'sha256-" + createHash("sha256").update(cartMapHint).digest("base64") + "'";
async function loadManifest() {
  const file = await readFile(
    path.join(process.cwd(), ".next/server/csp-hashes.json"),
    "utf8",
  );
  const {
    pages,
    runtimePatterns,
  }: {
    pages: Record<string, string[]>;
    runtimePatterns: string[];
  } = JSON.parse(file);
  return {
    pages,
    runtimeRoutes: runtimePatterns.map((pattern) => new RegExp(pattern)),
  };
}
let manifest: ReturnType<typeof loadManifest> | undefined;

export async function pagePolicy(pathname: string, development: boolean) {
  let staticHashes: string[] | undefined;
  let errorHashes: string[] = [];
  if (!development) {
    manifest ??= loadManifest();
    const { pages, runtimeRoutes } = await manifest;
    const route = pathname.replace(/\/$/, "") || "/";
    staticHashes = pages[route];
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
        hintHash,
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
