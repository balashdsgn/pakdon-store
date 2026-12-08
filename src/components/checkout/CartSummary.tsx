"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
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
  onRemovingLast,
  onExitComplete,
}: {
  lines: CartLine[];
  totals: ReturnType<typeof cartTotals>;
  offer: PromoResult | null;
  method: DeliveryMethod;
  busy: boolean;
  error: string;
  onRemovingLast: () => void;
  onExitComplete: () => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const summary = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (
        !(event.target instanceof Element) ||
        event.target.closest<HTMLElement>(".ck-line")?.dataset.lineId !== open
      )
        setOpen(null);
    };
    document.addEventListener("pointerdown", closeOutside, true);
    return () =>
      document.removeEventListener("pointerdown", closeOutside, true);
  }, [open]);
  useEffect(() => {
    const el = summary.current;
    if (!el) return;
    let frame = 0;
    function update() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!el) return;
        const top = parseFloat(getComputedStyle(el).top);
        el.dataset.stuck = String(
          window.scrollY > 0 &&
            Math.abs(el.getBoundingClientRect().top - top) <= 2,
        );
      });
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <aside
      aria-label="Состав заказа"
      className="ck-panel ck-summary"
      ref={summary}
    >
      <h2>Состав заказа</h2>
      <ul className="ck-lines">
        <AnimatePresence initial={false} onExitComplete={onExitComplete}>
          {lines.map((line) => (
            <CartLineItem
              key={line.id}
              line={line}
              open={open === line.id}
              onOpen={setOpen}
              onRemovingLast={onRemovingLast}
            />
          ))}
        </AnimatePresence>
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
        <strong key={totals.total} className="ck-money-change">
          {money(totals.total)}
        </strong>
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
