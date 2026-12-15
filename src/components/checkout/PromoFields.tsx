"use client";
import { useState } from "react";
import { sessionRead, sessionWrite, sessionRemove } from "@/lib/checkout/draft";
import { Field } from "@/components/ui/Field";
import type { PromoResult } from "@/lib/checkout/pricing";

export default function PromoFields({
  value,
  onChange,
  subtotal,
}: {
  value: PromoResult | null;
  onChange: (v: PromoResult | null) => void;
  subtotal: number;
}) {
  const [input, setInput] = useState(() => {
      const draft = sessionRead<string>("checkout-promo-input");
      return value?.code ?? (typeof draft === "string" ? draft : "");
    }),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function apply() {
    if (busy) return;
    if (!input.trim()) {
      setMessage("Введите промокод");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/promo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: input, cart: { subtotal } }),
      });
      if (!res.ok) throw new Error();
      const offer = (await res.json()) as PromoResult;
      if (offer.valid) sessionRemove("checkout-promo-input");
      onChange(offer.valid ? offer : null);
      setMessage(offer.valid ? "" : offer.message);
    } catch {
      setMessage("Не удалось проверить промокод. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="ck-fields">
      {value ? (
        <div className="ck-offer">
          <span role="status">
            {value.code} · {value.message}
          </span>
        </div>
      ) : (
        <Field
          label="Введите промокод"
          value={input}
          maxLength={30}
          autoCapitalize="characters"
          error={message}
          readOnly={busy}
          trailing={
            input.trim() ? (
              <button
                type="button"
                className="ck-apply-promo"
                aria-label="Применить промокод"
                disabled={busy}
                onClick={apply}
              >
                {busy ? "Проверяем…" : "Применить"}
              </button>
            ) : undefined
          }
          onChange={(e) => {
            const next = e.target.value.toUpperCase();
            setInput(next);
            sessionWrite("checkout-promo-input", next);
            setMessage("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void apply();
            }
          }}
        />
      )}
    </div>
  );
}
