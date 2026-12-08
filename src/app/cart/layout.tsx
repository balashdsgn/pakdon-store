import type { ReactNode } from "react";
import { CartMapPreload } from "@/components/checkout/CartMapPreload";
import { DemoOrderNotice } from "@/components/checkout/DemoOrderNotice";
import { RouteTransition } from "@/components/layout/RouteTransition";
import { Breadcrumbs } from "@/components/ui";
import "@/styles/checkout.css";
import "@/styles/checkout-interactions.css";

export default function CartLayout({ children }: { children: ReactNode }) {
  return (
    <RouteTransition>
      <CartMapPreload />
      <Breadcrumbs items={[{ label: "Корзина" }]} />
      <DemoOrderNotice />
      {children}
    </RouteTransition>
  );
}
