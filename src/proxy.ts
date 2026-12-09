import { NextResponse, type NextRequest } from "next/server";
import { requestAccess } from "./lib/security/access";
import { optimizerSource } from "./lib/security/image-access";
import { productDocument } from "./lib/security/product-document";
import { isPageAvailable } from "./lib/page-availability";
import { missingCatalogPage, pagePolicy } from "./lib/security/csp";

export const config = {
  matcher: ["/((?!api/(?:orders|leads|promo)(?:/|$)).*)"],
};

export async function proxy(req: NextRequest) {
  const gate = requestAccess(req);
  if (gate.denied) return gate.denied;
  const path = req.nextUrl.pathname;
  const missing =
    !isPageAvailable(path.replace(/\/$/, "")) ||
    (await missingCatalogPage(path));
  if (!missing || gate.credentials) {
    const product = await productDocument(
      req,
      path,
      gate.headers,
      Boolean(gate.credentials),
      missing,
    );
    if (product) return product;
  }
  const headers = new Headers(req.headers);
  headers.delete("x-pakdon-product-render");
  if (gate.credentials) headers.delete("authorization");
  headers.delete("x-nonce");
  headers.delete("content-security-policy");
  if (
    !path.startsWith("/api/") &&
    !path.startsWith("/_next/") &&
    !path.startsWith("/images/") &&
    !path.startsWith("/docs/") &&
    !["/icon.png", "/favicon.ico", "/robots.txt", "/sitemap.xml"].includes(path)
  ) {
    const policy = await pagePolicy(
      missing ? "/_not-found" : path,
      process.env.NODE_ENV !== "production",
    );
    if (policy.nonce) headers.set("x-nonce", policy.nonce);
    headers.set("Content-Security-Policy", policy.value);
    gate.headers.set("Content-Security-Policy", policy.value);
  }
  const opts = { request: { headers } };
  const signed =
    gate.credentials && optimizerSource(new URL(req.url), gate.credentials);
  const response = signed
    ? NextResponse.rewrite(signed, opts)
    : missing
      ? NextResponse.rewrite(new URL("/_not-found", req.url), opts)
      : NextResponse.next(opts);
  for (const [key, value] of gate.headers) response.headers.set(key, value);
  return response;
}
