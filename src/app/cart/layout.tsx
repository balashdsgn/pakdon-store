import type { ReactNode } from "react";
import { CartMapPreload } from "@/components/checkout/CartMapPreload";

export default function CartLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <CartMapPreload />
      {children}
    </>
  );
}
