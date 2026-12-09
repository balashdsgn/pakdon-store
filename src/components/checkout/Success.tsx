"use client";
import { useEffect, useRef, useState } from "react";
import Link from "@/components/ui/StoreLink";
import { money } from "@/lib/money";
import {
  sessionRead,
  sessionRemove,
  readPendingPayment,
} from "@/lib/checkout/draft";
import type { OrderReceipt } from "@/lib/checkout/order-memory";
import { typo } from "@/lib/format/typo";

export default function Success({
  receipt,
  id,
  phone,
  email,
}: {
  receipt: OrderReceipt | null;
  id: string;
  phone: string;
  email: string;
}) {
  const [local, setLocal] = useState<OrderReceipt | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const resetCopy = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (resetCopy.current) clearTimeout(resetCopy.current);
    },
    [],
  );
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
    if (resetCopy.current) clearTimeout(resetCopy.current);
    resetCopy.current = setTimeout(() => setCopyState("idle"), 1500);
  }
  useEffect(() => {
    if (readPendingPayment()?.id === id) sessionRemove("pending-payment");
    const stored = sessionRead<OrderReceipt>("receipt-" + id);
    if (stored?.id === id) setLocal(stored);
  }, [id]);
  const order = receipt ?? local;
  if (!order)
    return (
      <section className="ck-panel ck-receipt">
        <h1>Заказ не найден</h1>
        <p>Проверьте ссылку или вернитесь к покупкам.</p>
        <Link className="ck-button" href="/catalog">
          Перейти в каталог
        </Link>
      </section>
    );
  return (
    <section className="ck-panel ck-receipt">
      <h1>Заказ {order.number} оформлен</h1>
      {process.env.NEXT_PUBLIC_DEMO !== "true" && (
        <p>
          {order.payment === "invoice"
            ? "Счёт отправим на почту в течение рабочего дня."
            : "Менеджер свяжется с вами в рабочее время и подтвердит получение заказа."}
        </p>
      )}
      <h2>Состав заказа</h2>
      <ul className="ck-receipt-lines">
        {order.lines.map((l, i) => (
          <li key={i}>
            <span>
              {typo(l.name)}
              <small>{l.units.toLocaleString("ru-RU")} ед.</small>
            </span>
            <strong>{money(l.amount)}</strong>
          </li>
        ))}
      </ul>
      <div className="ck-total">
        <span>Итого</span>
        <strong>{money(order.total)}</strong>
      </div>
      <p>
        По вопросам заказа{" "}
        <a href={"tel:" + phone.replace(/[^\d+]/g, "")}>{phone}</a>{" "}
        <span aria-hidden="true">·</span>{" "}
        <a href={"mailto:" + email}>{email}</a>
      </p>
      <p>Сохраните ссылку — на этой странице будет информация о заказе.</p>
      <div className="ck-receipt-actions">
        <Link className="ck-button" href="/catalog">
          Вернуться в каталог
        </Link>
        <button
          className="ck-button soft"
          type="button"
          onClick={copyLink}
          aria-live="polite"
        >
          {copyState === "copied"
            ? "Скопировано"
            : copyState === "failed"
              ? "Скопируйте адрес страницы"
              : "Скопировать ссылку"}
        </button>
      </div>
    </section>
  );
}
