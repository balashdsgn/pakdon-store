"use client";
import { useState } from "react";
import { Accordion } from "radix-ui";
import type { PromoResult } from "@/lib/checkout/pricing";
import { CheckoutIcon } from "./MethodCards";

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
    <Accordion.Root
      type="single"
      collapsible
      defaultValue={value ? "promo" : undefined}
      className="ck-panel ck-promo"
    >
      <Accordion.Item value="promo">
        <Accordion.Header>
          <Accordion.Trigger className="ck-accordion">
            Промокод
            <CheckoutIcon name="collapse" />
          </Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content className="ck-accordion-content">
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
                  ×
                </button>
              </div>
            ) : (
              <>
                <label className="ck-field" data-invalid={!!message}>
                  <input
                    aria-label="Введите промокод"
                    value={input}
                    placeholder=" "
                    maxLength={30}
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
                  <span>Введите промокод</span>
                </label>
                {message && (
                  <small role="alert" className="ck-error">
                    {message}
                  </small>
                )}
                <button
                  type="button"
                  disabled={busy}
                  className="ck-button soft"
                  onClick={apply}
                >
                  {busy ? "Проверяем промокод…" : "Применить промокод"}
                </button>
              </>
            )}
          </div>
        </Accordion.Content>
      </Accordion.Item>
    </Accordion.Root>
  );
}
