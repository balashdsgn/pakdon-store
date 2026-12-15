"use client";
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useSheetSwipe } from "@/components/ui/useSheetSwipe";

const phoneQuery = "(max-width:767px)";
const isPhone = () => matchMedia(phoneQuery).matches;
function watchPhone(notify: () => void) {
  const match = matchMedia(phoneQuery);
  match.addEventListener("change", notify);
  return () => match.removeEventListener("change", notify);
}

const progress = "--checkout-close";

export function CartSheet({
  background,
  children,
}: {
  background?: ReactNode;
  children: ReactNode;
}) {
  const direct = Boolean(background);
  // On direct entry the site header is the only exposed part of the home
  // page. Mount the rails and hero when the user first uncovers them.
  const [uncovered, setUncovered] = useState(false);
  const mobile = useSyncExternalStore(watchPhone, isPhone, () => false);
  const active = usePathname() === "/cart";
  const router = useRouter();
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const closing = useRef(false);

  const move = useCallback((from: number, to: number, rebound = false) => {
    const node = stage.current;
    animation.current?.cancel();
    animation.current = null;
    if (!node) return;
    node.style.setProperty(progress, String(to));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    animation.current = node.animate(
      [{ [progress]: String(from) }, { [progress]: String(to) }],
      {
        duration: rebound ? 320 : Math.max(120, 380 * Math.abs(to - from)),
        easing: rebound
          ? "cubic-bezier(.15,1.25,.25,1)"
          : "cubic-bezier(.22,1,.36,1)",
      },
    );
  }, []);
  const close = useCallback(
    (from = 0) => {
      if (closing.current || !active) return;
      closing.current = true;
      if (direct) setUncovered(true);
      const leave = () => (direct ? router.replace("/") : router.back());
      move(from, 1);
      if (animation.current)
        void animation.current.finished.then(leave, () => {});
      else leave();
    },
    [active, direct, move, router],
  );

  useSheetSwipe(
    scroll,
    mobile && active,
    (fraction) => {
      if (closing.current) return;
      if (direct && !uncovered) setUncovered(true);
      animation.current?.cancel();
      stage.current?.style.setProperty(progress, String(fraction));
    },
    (fraction, dismiss) => {
      if (closing.current) return;
      if (dismiss) close(fraction);
      else move(fraction, 0, true);
    },
    panel,
  );

  useLayoutEffect(() => {
    if (!mobile) {
      // Interception is shared by all viewport sizes. Desktop uses the
      // regular document scroller, so start a fresh checkout at its top.
      if (!direct && !isPhone())
        window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const root = document.documentElement;
    const trigger = document.activeElement;
    const originalTop = window.scrollY;
    root.dataset.checkoutSheet = "open";
    const behind = document.querySelectorAll<HTMLElement>(
      ".skip, .site-head, .side, .footer, .floating-dock, .shop-page-content",
    );
    const locked = [...behind].filter(
      (el) =>
        !el.contains(stage.current) &&
        !el.inert &&
        !el.closest(".product-sheet-panel"),
    );
    panel.current?.focus({ preventScroll: true });
    locked.forEach((el) => {
      el.inert = true;
    });
    closing.current = false;
    if (!direct) move(1, 0);
    return () => {
      animation.current?.cancel();
      delete root.dataset.checkoutSheet;
      locked.forEach((el) => {
        el.inert = false;
      });
      if (!direct && isPhone() && window.scrollY !== originalTop)
        window.scrollTo({ top: originalTop, behavior: "instant" });
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, [direct, mobile, move]);

  useLayoutEffect(() => {
    if (!active || !mobile) return;
    function keyboard(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        document.querySelector(
          '[role="dialog"]:not(.ck-sheet),[data-radix-popper-content-wrapper],dialog[open]',
        )
      )
        return;
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        document.querySelectorAll<HTMLElement>(
          '.ck-sheet :is(a[href],button,input,textarea,select,[tabindex="0"]),.toast-region button',
        ),
      ).filter(
        (el) =>
          el.tabIndex >= 0 &&
          !el.matches(":disabled") &&
          !el.closest('[inert],[aria-hidden="true"]') &&
          el.getClientRects().length,
      );
      const first = focusable[0];
      const last = focusable.at(-1);
      const current = document.activeElement;
      if (event.shiftKey && (current === first || current === panel.current)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", keyboard);
    return () => document.removeEventListener("keydown", keyboard);
  }, [mobile, active, close]);

  return (
    <>
      {direct && (
        <div className="ck-home" inert aria-hidden="true">
          {uncovered && mobile && background}
        </div>
      )}
      <div className="ck-stage" ref={stage}>
        <div className="ck-dimmer" aria-hidden="true" />
        <div
          ref={panel}
          className="ck-sheet"
          role={mobile ? "dialog" : undefined}
          aria-modal={mobile || undefined}
          aria-labelledby={mobile ? "ck-sheet-title" : undefined}
          tabIndex={mobile ? -1 : undefined}
        >
          <header className="ck-sheet-heading" data-swipe-handle="">
            <h1 id="ck-sheet-title">Оформление заказа</h1>
            <button
              type="button"
              className="pressable"
              aria-label="Закрыть оформление заказа"
              onClick={() => close()}
            >
              <Icon name="close" size={20} />
            </button>
          </header>
          <div className="ck-sheet-scroll" ref={scroll}>
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
