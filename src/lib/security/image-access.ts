import { createHmac, timingSafeEqual } from "node:crypto";

// Next's optimizer requests same-origin originals without request headers.
// Authorize that one source internally without forwarding the Basic credentials.
const parameter = "__source";
function localImage(path: string) {
  return (
    path.startsWith("/images/") &&
    /\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(path)
  );
}
function signature(path: string, credentials: string) {
  return createHmac("sha256", credentials)
    .update("local-image-v1\0" + path)
    .digest("base64url");
}
export function authorizedImage(url: URL, credentials: string) {
  const given = url.searchParams.get(parameter);
  if (!given || !localImage(url.pathname)) return false;
  const expected = signature(url.pathname, credentials);
  return (
    Buffer.byteLength(given) === expected.length &&
    timingSafeEqual(Buffer.from(given), Buffer.from(expected))
  );
}
function optimizerImage(url: URL) {
  if (url.pathname !== "/_next/image") return;
  const value = url.searchParams.get("url");
  if (!value?.startsWith("/images/")) return;
  const image = new URL(value, url);
  if (image.origin === url.origin && localImage(image.pathname)) return image;
}
export function authorizedSource(url: URL, credentials: string) {
  return authorizedImage(optimizerImage(url) ?? url, credentials);
}
export function optimizerSource(url: URL, credentials: string) {
  const source = optimizerImage(url);
  if (!source || authorizedImage(source, credentials)) return;
  source.searchParams.set(parameter, signature(source.pathname, credentials));
  const rewrite = new URL(url);
  rewrite.searchParams.set("url", source.pathname + source.search);
  return rewrite;
}
