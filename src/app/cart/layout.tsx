import type { ReactNode } from "react";
import { CartMapPreload } from "@/components/checkout/CartMapPreload";
import { RouteTransition } from "@/components/layout/RouteTransition";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import "@/styles/checkout.css";
import "@/styles/checkout-interactions.css";

export default function CartLayout({ children }: { children: ReactNode }) {
  return (
    <RouteTransition>
      <CartMapPreload />
      <Breadcrumbs items={[{ label: "Корзина" }]} />
      {children}
    </RouteTransition>
  );
}
