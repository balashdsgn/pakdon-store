import { DemoOrderNotice } from "@/components/checkout/DemoOrderNotice";
import { RouteTransition } from "@/components/layout/RouteTransition";
import { pageMeta } from "@/lib/seo/metadata";
import { Breadcrumbs } from "@/components/ui";
import { CartMapPreload } from "@/components/checkout/CartMapPreload";
import Checkout from "@/components/checkout/Checkout";
import { catalog } from "@/lib/api/catalog";
import { checkout } from "@/lib/checkout/server";
import "@/styles/checkout.css";
import "@/styles/checkout-interactions.css";

export const metadata = pageMeta(
  "Корзина",
  "Проверьте состав заказа и выберите способ получения и оплаты упаковки.",
  "/cart",
);
export default async function CartPage() {
  const [factories, points, popular] = await Promise.all([
    checkout.getFactories(),
    checkout.getPickupPoints({}),
    catalog.getPopular(),
  ]);
  return (
    <RouteTransition>
      <>
        <CartMapPreload />
        <Breadcrumbs items={[{ label: "Корзина" }]} />
        <DemoOrderNotice />
        <Checkout factories={factories} points={points} popular={popular} />
      </>
    </RouteTransition>
  );
}
