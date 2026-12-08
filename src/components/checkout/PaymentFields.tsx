"use client";
import { useEffect, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { Checkbox, Field, Icon } from "@/components/ui";
import {
  allowedPayments,
  validInn,
  type CheckoutValues,
} from "@/lib/schemas/checkout";
import type { CompanyDetails } from "@/lib/checkout/demo-company";
import MethodCards, { paymentLabels } from "./MethodCards";
import { MethodContent } from "./MethodContent";
import { TextField } from "./CustomerFields";

type Lookup = {
  inn: string;
  status: "loading" | "ready" | "empty" | "error";
  company?: CompanyDetails;
};

export default function PaymentFields() {
  const {
    control,
    getValues,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useFormContext<CheckoutValues>();
  const [method, delivery, inn, payOnPickup] = useWatch({
    control,
    name: ["paymentMethod", "deliveryMethod", "inn", "payOnPickup"],
  });
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [highlighted, setHighlighted] = useState("");
  useEffect(() => {
    if (method !== "invoice" || !validInn(inn)) return;
    const cancel = new AbortController();
    setLookup({ inn, status: "loading" });
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          "/api/company-by-inn?inn=" + encodeURIComponent(inn),
          { signal: cancel.signal },
        );
        if (!res.ok) throw new Error();
        const company = (await res.json()) as CompanyDetails | null;
        if (cancel.signal.aborted || getValues("inn") !== inn) return;
        if (!company) {
          setLookup({ inn, status: "empty" });
          return;
        }
        if (getValues("companyLookupInn") !== inn) {
          const values = {
            companyName: company.name,
            kpp: inn.length === 10 ? company.kpp : undefined,
            legalAddress: company.legalAddress,
          };
          for (const key of ["companyName", "kpp", "legalAddress"] as const) {
            if (!getValues(key) && values[key])
              setValue(key, values[key]!, { shouldValidate: true });
          }
          setValue("companyLookupInn", inn);
          setHighlighted(inn);
        }
        setLookup({ inn, status: "ready", company });
      } catch {
        if (!cancel.signal.aborted) setLookup({ inn, status: "error" });
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      cancel.abort();
    };
  }, [inn, method, getValues, setValue]);
  function changeInn(raw: string) {
    const next = raw.replace(/\D/g, "").slice(0, 12);
    if (next === getValues("inn")) return;
    clearErrors(["inn", "companyName", "kpp", "legalAddress"]);
    for (const key of [
      "companyName",
      "kpp",
      "legalAddress",
      "companyLookupInn",
    ] as const)
      setValue(key, "");
    setValue("inn", next, { shouldDirty: true });
    setHighlighted("");
    setLookup(null);
    if ((next.length === 10 || next.length === 12) && !validInn(next))
      setError("inn", {
        type: "checksum",
        message: "Проверьте ИНН — не сходится контрольное число",
      });
  }
  const current = lookup?.inn === inn ? lookup : null;
  const note =
    method === "cash"
      ? "Оплата при получении"
      : method === "sbp"
        ? "После оформления покажем QR-код. На телефоне откроется приложение банка."
        : payOnPickup && delivery !== "pickup_point"
          ? "Оплатите картой при получении заказа."
          : "После оформления откроется защищённая страница оплаты банка. Чек придёт на почту.";
  return (
    <section className="ck-panel ck-method-panel">
      <h2>Способы оплаты</h2>
      <MethodCards
        name="payment"
        legend="Способы оплаты"
        labels={paymentLabels}
        values={allowedPayments(delivery)}
        selected={method}
        onChange={(v) => {
          setValue("paymentMethod", v, { shouldValidate: true });
          if (v !== "invoice")
            clearErrors(["inn", "companyName", "kpp", "legalAddress"]);
        }}
      />
      <MethodContent method={method}>
        {method === "invoice" ? (
          <>
            <Controller
              name="inn"
              control={control}
              render={({ field }) => (
                <Field
                  label="ИНН"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value}
                  onChange={(e) => changeInn(e.target.value)}
                  required
                  inputMode="numeric"
                  maxLength={12}
                  error={errors.inn?.message}
                  trailing={
                    current?.status === "loading" ? (
                      <span
                        className="spinner"
                        role="status"
                        aria-label="Ищем организацию"
                      />
                    ) : undefined
                  }
                />
              )}
            />
            {process.env.NEXT_PUBLIC_DEMO === "true" && (
              <button
                className="ck-demo-inn"
                type="button"
                onClick={() => changeInn("6122017154")}
              >
                Демо: подставить ИНН 6122017154
              </button>
            )}
            {current?.company && (
              <div className="ck-company-found" role="status">
                <span>
                  <Icon name="check" size={16} /> Найдено
                </span>
                <strong>{current.company.name}</strong>
                {current.company.kpp && (
                  <small>КПП {current.company.kpp}</small>
                )}
                {current.company.legalAddress && (
                  <small>{current.company.legalAddress}</small>
                )}
              </div>
            )}
            {current?.status === "empty" && (
              <p className="ck-note" role="status">
                Введите реквизиты организации вручную.
              </p>
            )}
            {current?.status === "error" && (
              <p className="ck-note" role="status">
                Не удалось получить реквизиты. Заполните их вручную.
              </p>
            )}
            <TextField
              name="companyName"
              title="Название организации или ИП"
              autoComplete="organization"
              required
              highlighted={!!inn && highlighted === inn}
            />
            {inn.length === 10 && (
              <TextField
                name="kpp"
                title="КПП"
                mode="numeric"
                maxLength={9}
                highlighted={highlighted === inn}
              />
            )}
            <TextField
              name="legalAddress"
              title="Юридический адрес"
              autoComplete="section-company street-address"
              highlighted={!!inn && highlighted === inn}
            />
          </>
        ) : (
          <>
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
            <p className="ck-note ck-payment-info">
              <Icon name="info" size={16} />
              <span>{note}</span>
            </p>
          </>
        )}
      </MethodContent>
    </section>
  );
}
