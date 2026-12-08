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
let manifest: Promise<Record<string, string[]>> | undefined;

export async function pagePolicy(pathname: string, development: boolean) {
  let staticHashes: string[] | undefined;
  let errorHashes: string[] = [];
  if (!development) {
    manifest ??= readFile(
      path.join(process.cwd(), ".next/server/csp-hashes.json"),
      "utf8",
    ).then(JSON.parse);
    const routes = await manifest;
    staticHashes = routes[pathname.replace(/\/$/, "") || "/"];
    errorHashes = [
      ...(routes["/_not-found"] ?? []),
      ...(routes["/_global-error"] ?? []),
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
