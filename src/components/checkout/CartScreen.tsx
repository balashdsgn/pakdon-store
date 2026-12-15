import type { ReactNode } from "react";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { catalog } from "@/lib/api/catalog";
import { checkout } from "@/lib/checkout/server";
import { defaults, deliveryCodes } from "@/lib/schemas/checkout";
import { CartEntry } from "./CartEntry";
import { CartSheet } from "./CartSheet";
import "@/styles/checkout.css";
import "@/styles/checkout-interactions.css";
import "@/styles/checkout-sheet.css";

export async function CartScreen({ background }: { background?: ReactNode }) {
  const [factories, points, popular] = await Promise.all([
    checkout.getFactories(),
    checkout.getPickupPoints({}),
    catalog.getPopular(),
  ]);
  const factory =
    background && defaults.deliveryMethod === "factory_pickup"
      ? factories.find((item) => item.id === defaults.factoryId)
      : undefined;
  return (
    <CartSheet background={background}>
      <Breadcrumbs items={[{ label: "Корзина" }]} />
      <CartEntry
        factories={factories}
        points={points}
        popular={popular}
        initialPickup={
          factory
            ? { address: factory.address, methods: deliveryCodes }
            : undefined
        }
      />
    </CartSheet>
  );
}
