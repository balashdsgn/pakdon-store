"use client";
import {
  createContext,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import type { Contacts } from "@/lib/api/types";
const SheetFooter = dynamic(() =>
  import("@/components/layout/Footer").then((m) => m.Footer),
);
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import type { ProductContent, ProductScreenData } from "./ProductContent";
import { ProductBack } from "./ProductBack";
import {
  releaseProductScroll,
  restoreListScroll,
} from "@/lib/product-navigation";

type Content = typeof ProductContent;
export const RegisterProductSheet = createContext<
  ((data: ProductScreenData, content: Content) => void) | null
>(null);
const phone = () => matchMedia("(max-width:767px)").matches;
function watchPhone(notify: () => void) {
  const match = matchMedia("(max-width:767px)");
  match.addEventListener("change", notify);
  return () => match.removeEventListener("change", notify);
}
const reduced = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
type Layer = {
  key: string;
  data: ProductScreenData;
  content: Content;
  scroll: number;
};

function movePanel(from: number, to: number, duration: number, spring = false) {
  const html = document.documentElement;
  html.style.setProperty("--sheet-close", String(to));
  if (reduced() || !duration) return null;
  return html.animate(
    [{ "--sheet-close": String(from) }, { "--sheet-close": String(to) }],
    {
      duration,
      easing: spring
        ? "cubic-bezier(.15,1.25,.25,1)"
        : "cubic-bezier(.22,1,.36,1)",
    },
  );
}
let desktopTransition: ViewTransition | undefined;
function changeDesktop(direction: "forward" | "back", apply: () => void) {
  if (!document.startViewTransition || reduced()) {
    apply();
    return;
  }
  const html = document.documentElement;
  const forward = direction === "forward";
  // Separate snapshots keep each page at its own scroll position.
  html.dataset.productLayer = forward ? "background" : "product";
  const transition = document.startViewTransition(() => {
    flushSync(apply);
    if (desktopTransition === transition)
      html.dataset.productLayer = forward ? "product" : "background";
  });
  desktopTransition = transition;
  // A second navigation can supersede the animation before its first frame.
  void transition.ready.catch(() => {});
  transition.finished
    .finally(() => {
      if (desktopTransition === transition) {
        delete html.dataset.productLayer;
        desktopTransition = undefined;
      }
    })
    .catch(() => {});
}

export function ProductSheetStack({
  base,
  outlet,
  contacts,
}: {
  base: ReactNode;
  outlet: ReactNode;
  contacts: Contacts;
}) {
  const mobileViewport = useSyncExternalStore(watchPhone, phone, () => false);
  const pathname = usePathname(),
    router = useRouter();
  const [stack, setStack] = useState<Layer[]>([]);
  const restoreDesktopPosition = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    restoreDesktopPosition.current?.();
    restoreDesktopPosition.current = null;
  }, [stack]);
  const latest = useRef<Layer[]>([]),
    animation = useRef<Animation | null>(null),
    closing = useRef(false);
  const clickedScroll = useRef<{ key: string; top: number } | null>(null);
  const baseScroll = useRef(0),
    lastActive = useRef<HTMLElement | null>(null);
  const gesture = useRef<{
    id: number;
    start: number;
    time: number;
    fraction: number;
  } | null>(null);
  const pop = useRef(false),
    nextKey = useRef(0);
  const register = useCallback((data: ProductScreenData, content: Content) => {
    const old = latest.current,
      prev = old.at(-1),
      mobile = phone(),
      isPop = pop.current;
    pop.current = false;
    const valid = (entry: Layer) =>
      entry.data.product.id === data.product.id &&
      entry.data.initialVariantId === data.initialVariantId;
    if (prev && valid(prev)) return;
    let index = old.findLastIndex(valid);
    if (isPop && index < 0)
      index = old.findLastIndex(
        (entry) => entry.data.product.id === data.product.id,
      );
    const back = index >= 0,
      next = back
        ? old.slice(0, index + 1)
        : [
            ...old,
            { key: "panel-" + ++nextKey.current, data, content, scroll: 0 },
          ];
    if (!prev) {
      baseScroll.current = window.scrollY;
      if (document.activeElement instanceof HTMLElement)
        lastActive.current = document.activeElement;
    } else if (!back) {
      const earlier = clickedScroll.current;
      const scrollArea = document.querySelector<HTMLElement>(
        '.product-sheet-panel[data-current="true"] .product-sheet-scroll',
      );
      prev.scroll =
        earlier?.key === prev.key
          ? earlier.top
          : mobile
            ? (scrollArea?.scrollTop ?? 0)
            : window.scrollY;
    }
    clickedScroll.current = null;
    latest.current = next;
    const apply = () => {
      setStack(next);
      closing.current = false;
      if (!mobile)
        restoreDesktopPosition.current = () =>
          window.scrollTo({ top: next.at(-1)!.scroll, behavior: "instant" });
    };
    if (mobile) {
      apply();
      animation.current?.cancel();
      if (!back) animation.current = movePanel(1, 0, 380);
      else movePanel(0, 0, 0);
    } else changeDesktop(back ? "back" : "forward", apply);
  }, []);
  useLayoutEffect(() => {
    const onPop = () => {
      pop.current = true;
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);
  useLayoutEffect(() => {
    if (pathname.startsWith("/product/") || !latest.current.length) return;
    latest.current = [];
    const restore = () => {
      restoreListScroll();
      releaseProductScroll();
      if (lastActive.current?.isConnected)
        lastActive.current.focus({ preventScroll: true });
    };
    const apply = () => {
      animation.current?.cancel();
      document.documentElement.style.removeProperty("--sheet-close");
      setStack([]);
      closing.current = false;
      if (phone()) restore();
      else restoreDesktopPosition.current = restore;
    };
    if (phone()) apply();
    else changeDesktop("back", apply);
  }, [pathname]);
  const active = stack.at(-1);
  useLayoutEffect(() => {
    if (!active) return;
    const html = document.documentElement,
      query = matchMedia("(max-width:767px)");
    const sync = () => {
      if (query.matches) {
        const header = document.querySelector(".site-head");
        if (header)
          html.style.setProperty(
            "--sheet-header-h",
            `${header.getBoundingClientRect().bottom}px`,
          );
        html.dataset.productSheet = "open";
        if (stack.length === 1 && window.scrollY !== baseScroll.current)
          window.scrollTo({ top: baseScroll.current, behavior: "instant" });
      } else delete html.dataset.productSheet;
    };
    if (query.matches) {
      const panel = document.querySelector<HTMLElement>(
        '.product-sheet-panel[data-current="true"] .product-sheet-scroll',
      );
      if (panel) panel.scrollTop = active.scroll;
    }
    sync();
    query.addEventListener("change", sync);
    return () => {
      query.removeEventListener("change", sync);
      delete html.dataset.productSheet;
    };
  }, [active, stack.length]);
  useLayoutEffect(() => {
    if (!active || !mobileViewport) return;
    const background = Array.from(
      document.querySelectorAll<HTMLElement>(".site-head,.side,.footer"),
    ).filter((el) => !el.closest(".product-sheet-panel"));
    const previous = background.map((el) => el.inert);
    background.forEach((el) => {
      el.inert = true;
    });
    return () =>
      background.forEach((el, i) => {
        el.inert = previous[i] ?? false;
      });
  }, [active, mobileViewport]);
  const close = useCallback(
    (from = 0) => {
      if (closing.current || !latest.current.length) return;
      closing.current = true;
      if (!phone()) {
        router.back();
        return;
      }
      animation.current?.cancel();
      animation.current = movePanel(from, 1, Math.max(120, 380 * (1 - from)));
      if (animation.current)
        animation.current.finished.then(
          () => router.back(),
          () => {},
        );
      else router.back();
    },
    [router],
  );
  useLayoutEffect(() => {
    if (!active || !phone()) return;
    const keyboard = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        document.querySelector(
          '.lightbox,[data-radix-popper-content-wrapper],[role="dialog"]:not(.product-sheet-panel)',
        )
      )
        return;
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key === "Tab") {
        const panel = document.querySelector<HTMLElement>(
          '.product-sheet-panel[data-current="true"]',
        );
        const items = Array.from(
          panel?.querySelectorAll<HTMLElement>(
            'a[href],button:not(:disabled),input,select,textarea,[tabindex="0"]',
          ) ?? [],
        ).filter(
          (el) =>
            el.tabIndex >= 0 &&
            !el.closest("[inert],[aria-hidden=true]") &&
            el.getClientRects().length,
        );
        const first = items[0],
          last = items.at(-1),
          focused = document.activeElement;
        if (event.shiftKey && (focused === first || focused === panel)) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && focused === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", keyboard);
    const frame = requestAnimationFrame(() => {
      const panel = document.querySelector<HTMLElement>(
        '.product-sheet-panel[data-current="true"]',
      );
      panel?.focus({ preventScroll: true });
    });
    return () => {
      document.removeEventListener("keydown", keyboard);
      cancelAnimationFrame(frame);
    };
  }, [active, close]);
  function start(e: PointerEvent<HTMLDivElement>) {
    if (closing.current || e.clientX > 24 || e.button !== 0) return;
    animation.current?.cancel();
    gesture.current = {
      id: e.pointerId,
      start: e.clientX,
      time: e.timeStamp,
      fraction: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    g.fraction = Math.max(0, Math.min(1, (e.clientX - g.start) / innerWidth));
    document.documentElement.style.setProperty(
      "--sheet-close",
      String(g.fraction),
    );
  }
  function end(e: PointerEvent<HTMLDivElement>, cancel = false) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    const speed = (e.clientX - g.start) / Math.max(1, e.timeStamp - g.time);
    if (!cancel && (g.fraction > 0.35 || speed > 0.5)) close(g.fraction);
    else animation.current = movePanel(g.fraction, 0, 320, true);
  }
  return (
    <RegisterProductSheet.Provider value={register}>
      <div
        className="product-presentation"
        data-has-sheet={Boolean(active)}
        onClickCapture={(e) => {
          if (
            !active ||
            !(e.target instanceof Element) ||
            !e.target.closest('a[href^="/product/"]')
          )
            return;
          const el = e.target.closest<HTMLElement>(".product-sheet-scroll");
          if (el)
            clickedScroll.current = {
              key: active.key,
              top: phone() ? el.scrollTop : window.scrollY,
            };
        }}
      >
        <div
          className="shop-page-base"
          inert={Boolean(active)}
          aria-hidden={active ? true : undefined}
        >
          {base}
        </div>
        {outlet}
        {active && <div className="product-sheet-dimmer" aria-hidden="true" />}
        {stack.map((layer, index) => {
          const current = index === stack.length - 1;
          return (
            <ProductBack.Provider key={layer.key} value={close}>
              <div
                className="product-sheet-panel"
                role={mobileViewport ? "dialog" : undefined}
                aria-modal={(mobileViewport && current) || undefined}
                aria-label={layer.data.product.name}
                tabIndex={-1}
                data-current={current}
                inert={!current}
                aria-hidden={!current}
                hidden={index < stack.length - 2}
              >
                <div className="product-sheet-scroll">
                  <div className="product-sheet-main">
                    <layer.content
                      data={layer.data}
                      active={current}
                      syncLocation={false}
                    />
                  </div>
                  {current && (
                    <div className="product-sheet-footer">
                      <SheetFooter contacts={contacts} anchored={false} />
                    </div>
                  )}
                </div>
                {current && (
                  <div
                    aria-hidden="true"
                    className="product-sheet-edge"
                    onPointerDown={start}
                    onPointerMove={move}
                    onPointerUp={end}
                    onPointerCancel={(e) => end(e, true)}
                  />
                )}
              </div>
            </ProductBack.Provider>
          );
        })}
      </div>
    </RegisterProductSheet.Provider>
  );
}
