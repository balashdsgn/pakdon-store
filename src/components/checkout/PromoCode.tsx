"use client";
import { useState } from "react";
import { Accordion, Button, Field, Icon } from "@/components/ui";
import type { PromoResult } from "@/lib/checkout/pricing";

export default function PromoCode({
  value,
  onChange,
  subtotal,
}: {
  value: PromoResult | null;
  onChange: (v: PromoResult | null) => void;
  subtotal: number;
}) {
  const [input, setInput] = useState(value?.code ?? ""),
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
      onChange(offer.valid ? offer : null);
      setMessage(offer.valid ? "" : offer.message);
    } catch {
      setMessage("Не удалось проверить промокод. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Accordion
      title="Промокод"
      defaultOpen={!!value}
      className="ck-panel ck-promo"
    >
      <div className="ck-fields">
        {value ? (
          <div className="ck-offer">
            <span role="status">
              {value.code} · {value.message}
            </span>
            <button
              type="button"
              className="ck-remove-code"
              aria-label="Убрать промокод"
              onClick={() => {
                onChange(null);
                setInput("");
                setMessage("");
              }}
            >
              <Icon name="close" size={20} />
            </button>
          </div>
        ) : (
          <>
            <Field
              label="Введите промокод"
              value={input}
              maxLength={30}
              autoCapitalize="characters"
              error={message}
              onChange={(e) => {
                setInput(e.target.value.toUpperCase());
                setMessage("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void apply();
                }
              }}
            />
            <Button size="m" tone="secondary" loading={busy} onClick={apply}>
              Применить промокод
            </Button>
          </>
        )}
      </div>
    </Accordion>
  );
}
