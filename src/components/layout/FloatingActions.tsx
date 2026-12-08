"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { Icon } from "@/components/ui";
import { cartTotal, useCart } from "@/store/cart";
import { money } from "@/lib/money";
import { assistantEnabled, openAssistant } from "@/lib/assistant";

export function FloatingActions() {
  const path = usePathname(),
    lines = useCart((s) => s.lines),
    total = cartTotal(lines),
    dock = useRef<HTMLDivElement>(null);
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
  const show =
    total > 0 &&
    !path.startsWith("/product/") &&
    !path.startsWith("/order/") &&
    path !== "/cart";
  return (
    <div ref={dock} className="floating-dock">
      {show && (
        <Link
          className="btn primary dock-cart"
          href="/cart"
          aria-label={"Корзина, " + money(total, 0)}
        >
          <Icon name="cart" />
          {money(total, 0)}
        </Link>
      )}
      <button
        type="button"
        className="dock-chat"
        aria-label="Чат с консультантом"
        aria-disabled={!assistantEnabled}
        disabled={!assistantEnabled}
        onClick={
          assistantEnabled ? () => openAssistant({ source: "chat" }) : undefined
        }
      >
        <Icon name="chat" />
      </button>
    </div>
  );
}
