import { pageMeta } from "@/lib/seo/metadata";
import { CartScreen } from "@/components/checkout/CartScreen";
import Home from "../page";

export const metadata = pageMeta(
  "Корзина",
  "Проверьте состав заказа и выберите способ получения и оплаты упаковки.",
  "/cart",
);

export default function CartPage() {
  return <CartScreen background={<Home />} />;
}
