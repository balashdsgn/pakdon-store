"use client";
import { useEffect, useRef, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import {
  allowedPayments,
  validInn,
  type CheckoutValues,
} from "@/lib/schemas/checkout";
import { Checkbox } from "@/components/ui";
import MethodCards, { paymentLabels } from "./MethodCards";
import { TextField } from "./CustomerFields";

export default function PaymentFields() {
  const { control, setValue, getValues, clearErrors } =
    useFormContext<CheckoutValues>();
  const method = useWatch({ control, name: "paymentMethod" }),
    delivery = useWatch({ control, name: "deliveryMethod" }),
    inn = useWatch({ control, name: "inn" });
  const [lookup, setLookup] = useState("");
  const previousInn = useRef<string | null>(null);
  useEffect(() => {
    if (previousInn.current && previousInn.current !== inn) {
      setValue("companyName", "");
      setValue("kpp", "");
    }
    previousInn.current = inn;
  }, [inn, setValue]);
  useEffect(() => {
    if (method !== "invoice" || !validInn(inn)) {
      setLookup("");
      return;
    }
    const cancel = new AbortController();
    const timer = setTimeout(async () => {
      setLookup("Проверяем ИНН…");
      try {
        const res = await fetch(
          "/api/company-by-inn?inn=" + encodeURIComponent(inn),
          { signal: cancel.signal },
        );
        if (!res.ok) throw new Error();
        const data = (await res.json()) as {
          name: string;
          kpp?: string;
        } | null;
        if (cancel.signal.aborted || getValues("inn") !== inn) return;
        if (data) {
          setValue("companyName", data.name, { shouldValidate: true });
          setValue("kpp", inn.length === 10 ? (data.kpp ?? "") : "", {
            shouldValidate: true,
          });
          setLookup("Реквизиты найдены. Проверьте название организации.");
        } else setLookup("Введите название организации или ИП вручную.");
      } catch {
        if (!cancel.signal.aborted)
          setLookup("Не удалось получить реквизиты. Заполните их вручную.");
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      cancel.abort();
    };
  }, [inn, method, getValues, setValue]);
  return (
    <section className="ck-panel">
      <h2>Способы оплаты</h2>
      <MethodCards
        name="payment"
        legend="Способы оплаты"
        labels={paymentLabels}
        values={allowedPayments(delivery)}
        selected={method}
        onChange={(value) => {
          setValue("paymentMethod", value, { shouldValidate: true });
          if (value !== "invoice") clearErrors(["inn", "companyName", "kpp"]);
        }}
      />
      <div className="ck-fields ck-enter" key={method}>
        {method === "invoice" && (
          <>
            <TextField
              name="inn"
              title="ИНН"
              required
              mode="numeric"
              maxLength={12}
            />
            {lookup && (
              <p role="status" className="ck-note">
                {lookup}
              </p>
            )}
            <TextField
              name="companyName"
              title="Название организации или ИП"
              required
              autoComplete="organization"
            />
            {inn.length === 10 && (
              <TextField name="kpp" title="КПП" mode="numeric" maxLength={9} />
            )}
          </>
        )}
        {method === "card" && delivery !== "pickup_point" && (
          <Controller
            name="payOnPickup"
            control={control}
            render={({ field }) => (
              <Checkbox
                label="Оплата при получении"
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        )}
        {method === "cash" && <p className="ck-note">Оплата при получении</p>}
      </div>
    </section>
  );
}
