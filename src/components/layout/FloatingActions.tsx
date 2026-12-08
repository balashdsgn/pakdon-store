"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, useDialog, BottomBar } from "@/components/ui";
import { cartTotal, useCart } from "@/store/cart";
import { money } from "@/lib/money";
export function FloatingActions() {
  const path = usePathname(),
    { open } = useDialog(),
    lines = useCart((s) => s.lines),
    value = cartTotal(lines);
  const floating =
    value > 0 &&
    !path.startsWith("/product/") &&
    !path.startsWith("/order/") &&
    path !== "/cart";
  return (
    <>
      {floating && (
        <BottomBar className="floating-cart">
          <Link href="/cart" className="btn primary">
            <Icon name="cart" />
            {money(value, 0)}
          </Link>
        </BottomBar>
      )}
      <button
        className="chat-action"
        type="button"
        aria-label="Открыть чат"
        onClick={() => open("chat")}
      >
        <Icon name="chat" size={28} />
      </button>
    </>
  );
}
