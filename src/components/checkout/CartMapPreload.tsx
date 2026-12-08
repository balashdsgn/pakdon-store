import { cartMapHint } from "@/lib/security/cart-map-hint";

export function CartMapPreload() {
  return <script dangerouslySetInnerHTML={{ __html: cartMapHint }} />;
}
