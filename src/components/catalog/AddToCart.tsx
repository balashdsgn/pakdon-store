"use client";
import Link from "@/components/ui/StoreLink";
import { type CartLine, useCart } from "@/store/cart";
import { Button } from "@/components/ui/Button";
import { Stepper } from "@/components/ui/Stepper";
import { useDialog } from "@/components/ui/state";
import { openAssistant } from "@/lib/assistant";
export function AddToCart({
  line,
  available = true,
  long = false,
  showLink = false,
  label = "уп.",
  editable = false,
}: {
  line: CartLine;
  available?: boolean;
  long?: boolean;
  showLink?: boolean;
  label?: string;
  editable?: boolean;
}) {
  const qty = useCart((s) => s.lines.find((x) => x.id === line.id)?.packs ?? 0),
    { open, toast } = useDialog();
  async function change(n: number) {
    const cart = useCart.getState(),
      index = cart.lines.findIndex((x) => x.id === line.id);
    if (index < 0) {
      // No toast: the button turns into a counter and the floating cart
      // shows "+1", so a toast would only cover the control just tapped.
      await cart.add(line, Math.max(1, n));
      return;
    }
    const removed = cart.lines[index];
    await cart.setQuantity(line.id, n);
    if (n === 0 && removed)
      toast("Товар удалён", {
        action: {
          label: "Отменить",
          onClick: () => void useCart.getState().restore(removed, index),
        },
      });
  }
  if (!available)
    return (
      <div className="buy-action">
        <Button
          tone="secondary"
          onClick={() =>
            openAssistant(
              {
                source: "product",
                productId: line.productId,
                variantId: line.variantId,
              },
              () => open("lead", "Под заказ · " + line.name),
            )
          }
        >
          Под заказ
        </Button>
      </div>
    );
  return (
    <div className={"buy-action" + (long ? " long" : "")}>
      <div className="buy-morph" data-filled={qty > 0}>
        <div className="buy-first" inert={qty > 0}>
          <Button onClick={() => void change(1)}>
            {long ? "Добавить в корзину" : "В корзину"}
          </Button>
        </div>
        <div className="buy-number" inert={!qty}>
          <Stepper
            key={qty > 0 ? "filled" : "empty"}
            value={qty || 1}
            editable={editable}
            max={editable ? 9999 : 999}
            onChange={change}
            label={label}
          />
        </div>
      </div>
      {showLink && qty > 0 && (
        <Link href="/cart" intent scroll={false} className="plain-link">
          В корзине · Перейти
        </Link>
      )}
    </div>
  );
}
