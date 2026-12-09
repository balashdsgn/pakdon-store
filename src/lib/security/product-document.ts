import { createHash, timingSafeEqual } from "node:crypto";
import { productRenderKey } from "./csp";

const internalHeader = "x-pakdon-product-render";
function matchesKey(value: string | null, key: string) {
  if (!value || value.length !== key.length) return false;
  const a = Buffer.from(value),
    b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}
// Do not authorize arbitrary inline JavaScript. Only Next's serialized Flight
// records and the structured-data blocks can change when a product is revalidated.
export function productDocumentPolicy(html: string, policy: string) {
  if (policy.includes("'strict-dynamic'")) return policy;
  const extra = new Set<string>();
  for (const [, attributes, script] of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    if (!script || /\bsrc\s*=/i.test(attributes!)) continue;
    const flight = /^self\.__next_f\.push\(([\s\S]+)\)$/.exec(script);
    const structured = /\btype\s*=\s*["']application\/ld\+json["']/i.test(
      attributes!,
    );
    if (!flight && !structured) continue;
    try {
      const data: unknown = JSON.parse(flight ? flight[1]! : script);
      if (
        flight &&
        !(
          Array.isArray(data) &&
          data.length === 2 &&
          [1, 2, 3].includes(data[0]) &&
          (data[1] === null || typeof data[1] === "string")
        )
      )
        continue;
      if (
        structured &&
        (!data || typeof data !== "object" || !("@context" in data))
      )
        continue;
    } catch {
      continue;
    }
    const hash =
      "'sha256-" + createHash("sha256").update(script).digest("base64") + "'";
    if (!policy.includes(hash)) extra.add(hash);
  }
  return extra.size
    ? policy.replace(
        "script-src 'self'",
        "script-src 'self' " + [...extra].join(" "),
      )
    : policy;
}

export async function productDocument(
  request: Request,
  pathname: string,
  accessHeaders: Headers,
  authenticated: boolean,
  protectedError = false,
) {
  const flightHeaders = [
    "rsc",
    "next-router-state-tree",
    "next-router-prefetch",
    "next-router-segment-prefetch",
  ];
  const flight = flightHeaders.some((name) => request.headers.has(name));
  if (
    process.env.NODE_ENV !== "production" ||
    !["GET", "HEAD"].includes(request.method) ||
    (!protectedError && (!/^\/product\/[^/]+\/?$/.test(pathname) || flight))
  )
    return null;
  const key = await productRenderKey();
  if (!key || matchesKey(request.headers.get(internalHeader), key)) return null;
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error("Invalid local rendering port");
  const local = new URL(`http://127.0.0.1:${port}`);
  local.pathname = protectedError ? "/_not-found" : pathname;
  const headers = new Headers({
    [internalHeader]: key,
    accept: "text/html",
    "accept-encoding": "identity",
  });
  if (protectedError && flight) {
    for (const name of flightHeaders) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
  }
  const authorization = request.headers.get("authorization");
  if (authenticated && authorization)
    headers.set("authorization", authorization);
  // Read the exact response served by Next's ISR cache, including on the
  // request racing background regeneration. Never use a client-supplied host.
  const init: RequestInit = { headers, cache: "no-store", redirect: "manual" };
  let source = await fetch(local, init);
  if (source.status === 404 && !protectedError) {
    // Next's missing on-demand SSG path renders an error shell without CSS.
    // Serve the full error layout, using its own current document policy.
    await source.arrayBuffer();
    local.pathname = "/_not-found";
    source = await fetch(local, init);
  }
  const outgoing = new Headers(accessHeaders);
  for (const name of [
    "content-type",
    "cache-control",
    "etag",
    "vary",
    "link",
    "x-nextjs-cache",
    "x-nextjs-prerender",
    "location",
  ]) {
    const value = source.headers.get(name);
    if (value && !(name === "cache-control" && accessHeaders.has(name)))
      outgoing.set(name, value);
  }
  const bytes = await source.arrayBuffer();
  const policy = source.headers.get("content-security-policy");
  if (!policy) throw Error("Missing document policy");
  outgoing.set(
    "content-security-policy",
    productDocumentPolicy(new TextDecoder().decode(bytes), policy),
  );
  outgoing.set("content-length", String(bytes.byteLength));
  return new Response(request.method === "HEAD" ? null : bytes, {
    status: source.status,
    headers: outgoing,
  });
}
