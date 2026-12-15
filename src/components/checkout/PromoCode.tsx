"use client";
import { useState, type ComponentProps } from "react";
import dynamic from "next/dynamic";
import { sessionRead } from "@/lib/checkout/draft";
import { Accordion } from "@/components/ui/Accordion";
const Fields = dynamic(() => import("./PromoFields"));
export default function PromoCode(props: ComponentProps<typeof Fields>) {
  const [open, setOpen] = useState(() =>
    Boolean(props.value || sessionRead("checkout-promo-input")),
  );
  return (
    <Accordion
      title="Промокод"
      className="ck-panel ck-promo"
      open={open}
      onOpenChange={setOpen}
    >
      <Fields {...props} />
    </Accordion>
  );
}
