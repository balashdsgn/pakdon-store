"use client";
import { money } from "@/lib/money";
import type { CartLine } from "@/store/cart";
import type { DeliveryMethod } from "@/lib/schemas/checkout";
import type { cartTotals, PromoResult } from "@/lib/checkout/pricing";
import CartLineItem from "./CartLineItem";

export default function CartSummary({
  lines,
  totals,
  offer,
  method,
  busy,
  error,
}: {
  lines: CartLine[];
  totals: ReturnType<typeof cartTotals>;
  offer: PromoResult | null;
  method: DeliveryMethod;
  busy: boolean;
  error: string;
}) {
  return (
    <aside className="ck-panel ck-summary">
      <h2>Состав заказа</h2>
      <ul className="ck-lines">
        {lines.map((line) => (
          <CartLineItem key={line.id} line={line} />
        ))}
      </ul>
      {(offer || lines.some((line) => line.custom?.promoCode)) && (
        <dl className="ck-breakdown">
          <div>
            <dt>Товары</dt>
            <dd>{money(totals.subtotal)}</dd>
          </div>
          {totals.discount > 0 && (
            <div>
              <dt>Скидка по промокоду</dt>
              <dd>−{money(totals.discount)}</dd>
            </div>
          )}
          <div>
            <dt>Доставка</dt>
            <dd>
              {totals.delivery === 0
                ? "Бесплатно"
                : method === "pickup_point"
                  ? "По тарифу службы"
                  : "Уточнит менеджер"}
            </dd>
          </div>
        </dl>
      )}
      <div className="ck-total">
        <span>Итого</span>
        <strong>{money(totals.total)}</strong>
      </div>
      <div className="ck-order-action">
        {error && (
          <p role="alert" className="ck-error">
            {error}
          </p>
        )}
        <button
          type="submit"
          form="ck-order"
          className="ck-button"
          disabled={busy}
        >
          {busy ? "Оформляем заказ…" : "Оформить заказ"}
        </button>
        <small className="ck-note">
          Нажимая «Оформить заказ», вы принимаете условия{" "}
          <a href="/offer" target="_blank" rel="noopener noreferrer">
            публичной оферты
          </a>
          .
        </small>
      </div>
    </aside>
  );
}
