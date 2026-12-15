"use client";
import Link from "@/components/ui/StoreLink";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { cartTotal, useCart } from "@/store/cart";
import { money } from "@/lib/money";
import { assistantEnabled, openAssistant } from "@/lib/assistant";

export function FloatingActions() {
  const path = usePathname(),
    lines = useCart((s) => s.lines),
    total = cartTotal(lines),
    packs = lines.reduce((sum, line) => sum + line.packs, 0),
    dock = useRef<HTMLDivElement>(null),
    previous = useRef<number | null>(null),
    [gain, setGain] = useState<{ n: number; key: number } | null>(null);
  // Restoring the cart from storage (page load, another tab) is not an
  // addition: re-base the counter so no "+N" flashes.
  useEffect(
    () =>
      useCart.persist.onFinishHydration((state) => {
        previous.current = state.lines.reduce((sum, l) => sum + l.packs, 0);
      }),
    [],
  );
  // "+1" over the cart replaces the "added to cart" toast.
  useEffect(() => {
    const before = previous.current;
    previous.current = packs;
    if (before === null || packs <= before) return;
    setGain({ n: packs - before, key: Date.now() });
    const t = setTimeout(() => setGain(null), 700);
    return () => clearTimeout(t);
  }, [packs]);
  useLayoutEffect(() => {
    const el = dock.current;
    if (!el) return;
    const set = () =>
      document.body.style.setProperty("--dock-h", el.offsetHeight + "px");
    const ob = new ResizeObserver(set);
    ob.observe(el);
    set();
    return () => {
      ob.disconnect();
      document.body.style.removeProperty("--dock-h");
    };
  }, []);
  const show = total > 0 && !path.startsWith("/order/") && path !== "/cart";
  // Check only the narrow strip occupied by the dock when scrolling stops.
  // This also works for cards hydrated later or inside a horizontal rail.
  useEffect(() => {
    const node = dock.current;
    if (!node) return;
    let timer: ReturnType<typeof setTimeout>;
    function avoidButtons() {
      if (!node) return;
      const cart = node.querySelector<HTMLElement>(".dock-cart");
      if (
        !matchMedia("(width < 75em)").matches ||
        path === "/cart" ||
        path.startsWith("/product/")
      ) {
        node.style.removeProperty("--dock-lift");
        return;
      }
      const top = node.offsetTop;
      const left = (cart ?? node).getBoundingClientRect().left;
      const right = node.getBoundingClientRect().right;
      const bottom = top + node.offsetHeight;
      let lift = 0;
      for (let x = left + 1; x < right; x += 32) {
        for (const y of [top + 1, (top + bottom) / 2, bottom - 1]) {
          const button = document
            .elementsFromPoint(x, y)
            .find((el) => el.matches(".card-body .buy-action, .calc-actions"));
          if (button)
            lift = Math.max(
              lift,
              bottom - button.getBoundingClientRect().top + 8,
            );
        }
      }
      node.style.setProperty("--dock-lift", lift + "px");
    }
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(avoidButtons, 110);
    }
    schedule();
    window.addEventListener("scroll", schedule, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", schedule);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
    };
  }, [show, path, total]);
  return (
    <div ref={dock} className="floating-dock">
      {show && (
        <Link
          className="btn primary dock-cart"
          href="/cart"
          intent
          scroll={false}
          aria-label={"Корзина, " + money(total, 0)}
        >
          <Icon name="cart" size={20} />
          <span key={total} className="dock-sum">
            {money(total, 0)}
          </span>
          {gain && (
            <span key={gain.key} className="dock-gain" aria-hidden="true">
              +{gain.n}
            </span>
          )}
        </Link>
      )}
      <button
        type="button"
        className="dock-chat"
        aria-label="Чат с консультантом"
        aria-disabled={!assistantEnabled}
        disabled={!assistantEnabled}
        onClick={
          assistantEnabled ? () => openAssistant({ source: "chat" }) : undefined
        }
      >
        <Icon name="chat" size={20} />
      </button>
    </div>
  );
}
