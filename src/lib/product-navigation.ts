"use client";
type Source = { href: string; y: number; product: string };
const key = "pakdon:product-return";
let selected: { variant: string; index: number } | null = null;
let nativeScrollMode: ScrollRestoration | undefined;
export function rememberProductOrigin(href: string, variant = "", photo = 0) {
  const url = new URL(href, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith("/product/"))
    return;
  // Mark the originating history entry before the router pushes the product.
  // Otherwise Back scrolls the outgoing product before its snapshot is taken.
  if (
    history.scrollRestoration === "auto" &&
    matchMedia("(min-width:768px)").matches
  ) {
    nativeScrollMode = history.scrollRestoration;
    history.scrollRestoration = "manual";
  }
  if (variant) selected = { variant, index: photo };
  if (location.pathname.startsWith("/product/")) return;
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({
        href: location.pathname + location.search,
        y: scrollY,
        product: url.pathname,
      } satisfies Source),
    );
  } catch {
    /* Storage can be disabled. */
  }
}
export function selectedProductPhoto(variant: string, count: number) {
  return selected?.variant === variant
    ? Math.max(0, Math.min(count - 1, selected.index))
    : 0;
}
export function clearOpeningPhoto() {
  selected = null;
}
function source(): Source | null {
  try {
    const data = JSON.parse(sessionStorage.getItem(key) || "null");
    return data && typeof data.href === "string" && Number.isFinite(data.y)
      ? data
      : null;
  } catch {
    return null;
  }
}
export function restoreListScroll() {
  const saved = source();
  if (saved?.href === location.pathname + location.search)
    window.scrollTo({ top: saved.y, behavior: "instant" });
}
export function releaseProductScroll() {
  if (nativeScrollMode === undefined) return;
  history.scrollRestoration = nativeScrollMode;
  nativeScrollMode = undefined;
}
export function navigateBack(
  router: { back: () => void; push: (href: string) => void },
  fallback: string,
) {
  if (source()?.product === location.pathname && history.length > 1)
    router.back();
  else router.push(fallback);
}
