import { pageMeta } from "@/lib/seo/metadata";
import Checkout from "@/components/checkout/Checkout";
import { catalog } from "@/lib/api/catalog";
import { checkout } from "@/lib/checkout/server";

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
  return <Checkout factories={factories} points={points} popular={popular} />;
}
