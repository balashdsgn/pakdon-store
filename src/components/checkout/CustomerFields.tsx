"use client";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { IMaskInput } from "react-imask";
import { useId, type HTMLInputTypeAttribute } from "react";
import type { CheckoutValues } from "@/lib/schemas/checkout";

type TextFieldName =
  | "fullName"
  | "email"
  | "inn"
  | "kpp"
  | "companyName"
  | "address"
  | "apartment"
  | "driverComment";
export function TextField({
  name,
  title,
  type = "text",
  autoComplete,
  required = false,
  list,
  mode,
  maxLength,
  hint,
  placeholder,
}: {
  name: TextFieldName;
  title: string;
  type?: HTMLInputTypeAttribute;
  autoComplete?: string;
  required?: boolean;
  list?: string;
  mode?: "numeric" | "text" | "email";
  maxLength?: number;
  hint?: string;
  placeholder?: string;
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext<CheckoutValues>();
  const id = useId(),
    error = errors[name]?.message;
  return (
    <div className="ck-field-wrap">
      <label className="ck-field" data-invalid={!!error}>
        <input
          {...register(name)}
          id={id}
          type={type}
          required={required}
          inputMode={mode}
          list={list}
          maxLength={maxLength}
          autoComplete={autoComplete}
          placeholder={placeholder || " "}
          aria-label={title}
          aria-invalid={!!error}
          aria-describedby={error || hint ? id + "-desc" : undefined}
        />
        <span>{title}</span>
      </label>
      {(error || hint) && (
        <small className={error ? "ck-error" : "ck-note"} id={id + "-desc"}>
          {error || hint}
        </small>
      )}
    </div>
  );
}
export default function CustomerFields() {
  const {
    control,
    formState: { errors },
  } = useFormContext<CheckoutValues>();
  const invoice = useWatch({ control, name: "paymentMethod" }) === "invoice";
  const id = useId();
  return (
    <div className="ck-fields">
      <TextField name="fullName" title="ФИО" required autoComplete="name" />
      <div className="ck-field-wrap">
        <label className="ck-field" data-invalid={!!errors.phone}>
          <Controller
            control={control}
            name="phone"
            render={({ field }) => (
              <IMaskInput
                name={field.name}
                inputRef={field.ref}
                onBlur={field.onBlur}
                mask="+{7} (000) 000-00-00"
                value={field.value}
                onAccept={(value: string) => field.onChange(value)}
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                aria-label="Телефон"
                placeholder="+7 (___) ___-__-__"
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? id : undefined}
              />
            )}
          />
        </label>
        {errors.phone && (
          <small className="ck-error" id={id}>
            {errors.phone.message}
          </small>
        )}
      </div>
      <TextField
        name="email"
        type="email"
        title="Почта"
        required
        autoComplete="email"
        hint={invoice ? "Счёт придёт на эту почту" : undefined}
      />
    </div>
  );
}
