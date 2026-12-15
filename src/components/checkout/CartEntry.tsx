"use client";
import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentProps } from "react";
import { useCart, useCartReady } from "@/store/cart";
import { readPendingPayment } from "@/lib/checkout/draft";
import { EmptyCart, InitialPickup, LoadingCart } from "./CartPreview";
const Checkout = dynamic(() => import("./Checkout"), { loading: LoadingCart });
export function CartEntry({
  initialPickup,
  ...props
}: ComponentProps<typeof Checkout> & {
  initialPickup?: React.ContextType<typeof InitialPickup>;
}) {
  return (
    <InitialPickup value={initialPickup}>
      <CartBody {...props} />
    </InitialPickup>
  );
}
function CartBody(props: ComponentProps<typeof Checkout>) {
  const ready = useCartReady();
  const filled = useCart((s) => s.lines.length > 0);
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (ready && (filled || readPendingPayment())) setStarted(true);
  }, [ready, filled]);
  // Keep the mounted form alive for the removal animation and pending payment.
  if (started || (ready && filled)) return <Checkout {...props} />;
  if (ready) return <EmptyCart popular={props.popular} />;
  return (
    <>
      <div className="cart-preview-loading">
        <LoadingCart />
      </div>
      <div className="cart-preview-empty">
        <EmptyCart popular={props.popular} />
      </div>
    </>
  );
}
