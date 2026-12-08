"use client";
type Source = {
  href: string;
  y: number;
  variant: string;
  scope: string;
  product: string;
};
const key = "pakdon:last-product-source";
const photoKey = "pakdon:opening-product-photo";
type OpeningPhoto = { variant: string; index: number };
let openingPhoto: OpeningPhoto | null = null;
let current: Source | null = null,
  restore: Source | null = null;
const listeners = new Set<() => void>();
function source() {
  if (current) return current;
  try {
    const data = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (
      data &&
      typeof data.href === "string" &&
      data.href.startsWith("/") &&
      !data.href.startsWith("//") &&
      Number.isFinite(data.y)
    )
      current = data;
  } catch {}
  return current;
}
export function rememberProductOrigin(
  href: string,
  variant = "",
  scope = "",
  photo = 0,
) {
  const url = new URL(href, location.href);
  if (
    url.origin !== location.origin ||
    !url.pathname.startsWith("/product/") ||
    url.pathname === location.pathname
  )
    return;
  const from = location.pathname + location.search;
  if (
    !scope &&
    current?.href === from &&
    current.product === url.pathname &&
    current.scope
  )
    return;
  openingPhoto = variant && photo > 0 ? { variant, index: photo } : null;
  current = {
    href: from,
    y: window.scrollY,
    variant: variant || url.searchParams.get("v") || "",
    scope,
    product: url.pathname,
  };
  try {
    sessionStorage.setItem(key, JSON.stringify(current));
    if (openingPhoto)
      sessionStorage.setItem(photoKey, JSON.stringify(openingPhoto));
    else sessionStorage.removeItem(photoKey);
  } catch {}
  listeners.forEach((f) => f());
}
export function subscribeToCard(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function isMorphSource(variant: string, scope: string) {
  const s = source();
  return (
    s?.variant === variant &&
    s?.scope === scope &&
    s?.href === location.pathname + location.search
  );
}
// Next can render the destination before it updates location. Use the variant selected
// by the server, and consume this one-shot value when Embla is ready.
export function selectedProductPhoto(variant: string, count: number) {
  if (typeof window === "undefined") return 0;
  let photo = openingPhoto;
  if (!photo)
    try {
      photo = JSON.parse(sessionStorage.getItem(photoKey) ?? "null");
    } catch {}
  return photo?.variant === variant && Number.isInteger(photo.index)
    ? Math.max(0, Math.min(count - 1, photo.index))
    : 0;
}
export function clearOpeningPhoto() {
  openingPhoto = null;
  try {
    sessionStorage.removeItem(photoKey);
  } catch {}
}
export function restoreListScroll() {
  const s = restore ?? source();
  if (!s || s.href !== location.pathname + location.search) return;
  restore = null;
  window.scrollTo({ top: s.y, behavior: "instant" });
}

type BackRouter = { back: () => void; push: (href: string) => void };
export function navigateBackWithMorph(router: BackRouter, fallback: string) {
  const s = source();
  if (!s || s.product !== location.pathname || history.length < 2) {
    router.push(fallback);
    return;
  }
  restore = s;
  if (
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    router.back();
    return;
  }
  const hero = document.querySelector<HTMLElement>("[data-product-photo]");
  if (!hero) {
    router.back();
    return;
  }
  let to: HTMLElement | undefined;
  hero.style.viewTransitionName = "product-hero";
  const transition = document.startViewTransition(async () => {
    router.back();
    const started = performance.now();
    while (
      (location.pathname + location.search !== s.href ||
        document.querySelector("[data-product-photo]")) &&
      performance.now() - started < 800
    )
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
    if (location.pathname + location.search !== s.href) return;
    restoreListScroll();
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => resolve()),
    );
    const cards = Array.from(
      document.querySelectorAll<HTMLElement>("[data-card]"),
    );
    const target = cards
      .find(
        (el) => el.dataset.card === s.variant && el.dataset.scope === s.scope,
      )
      ?.querySelector<HTMLElement>(".card-picture");
    if (target) {
      const rect = target.getBoundingClientRect();
      if (
        rect.bottom > 0 &&
        rect.top < innerHeight &&
        rect.right > 0 &&
        rect.left < innerWidth
      ) {
        to = target;
        to.style.viewTransitionName = "product-hero";
      }
    }
  });
  const clean = () => {
    hero.style.removeProperty("view-transition-name");
    to?.style.removeProperty("view-transition-name");
  };
  transition.finished.then(clean, clean);
}
