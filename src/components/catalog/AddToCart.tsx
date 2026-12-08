"use client";
import {openAssistant} from "@/lib/assistant";
import Link from "next/link";
import type { CartLine } from "@/store/cart";
import { useCart } from "@/store/cart";
import { Button, Stepper, useDialog } from "@/components/ui";
export function AddToCart({
  line,
  available = true,
  long = false,
  showLink = false,
  label = "уп.",
}: {
  line: CartLine;
  available?: boolean;
  long?: boolean;
  showLink?: boolean;
  label?: string;
}) {
  const qty = useCart((s) => s.lines.find((x) => x.id === line.id)?.packs ?? 0),
    { open, toast } = useDialog();
  const change = async (v: number) => {
    const cart = useCart.getState();
    if (!qty) {
      await cart.add(line, 1);
      toast("Товар добавлен в корзину");
    } else {
      await cart.setQuantity(line.id, v);
      if (!v) toast("Товар удалён", () => useCart.getState().add(line, qty));
    }
  };
  return (
    <div className={"buy-action " + (long ? "long" : "")}>
      {!available ? (
        <Button
          tone="secondary"
          onClick={() => openAssistant({source:"product",productId:line.productId,variantId:line.variantId},()=>open("lead", "Под заказ · " + line.name))}
        >
          Под заказ
        </Button>
      ) : qty ? (
        <>
          <Stepper value={qty} onChange={change} label={label} />
          {showLink && (
            <Link href="/cart" className="plain-link">
              В корзине · Перейти
            </Link>
          )}
        </>
      ) : (
        <Button onClick={() => change(1)}>
          {long ? "Добавить в корзину" : "В корзину"}
        </Button>
      )}
    </div>
  );
}
