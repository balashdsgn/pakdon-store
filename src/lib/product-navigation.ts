"use client";
const origins = new Map<string, string>();
export function rememberProductOrigin(href: string) {
  const url = new URL(href, location.href);
  if (
    url.origin === location.origin &&
    url.pathname.startsWith("/product/") &&
    url.pathname !== location.pathname
  )
    origins.set(url.pathname, location.pathname + location.search);
}
export function hasProductOrigin() {
  return (
    origins.has(location.pathname) ||
    Boolean(
      document.referrer &&
      new URL(document.referrer).origin === location.origin,
    )
  );
}
