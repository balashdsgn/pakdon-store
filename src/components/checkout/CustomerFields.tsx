"use client";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import type { ComponentProps } from "react";
import { Field, PhoneField } from "@/components/ui";
import type { CheckoutValues } from "@/lib/schemas/checkout";

type TextFieldName =
  | "fullName"
  | "email"
  | "inn"
  | "kpp"
  | "companyName"
  | "legalAddress"
  | "address"
  | "apartment"
  | "driverComment";
export function TextField({
  name,
  title,
  mode,
  ...props
}: Omit<ComponentProps<typeof Field>, "label" | "name"> & {
  name: TextFieldName;
  title: string;
  mode?: ComponentProps<typeof Field>["inputMode"];
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext<CheckoutValues>();
  return (
    <Field
      {...register(name)}
      {...props}
      inputMode={mode}
      label={title}
      error={errors[name]?.message}
    />
  );
}

export default function CustomerFields() {
  const {
    control,
    formState: { errors },
  } = useFormContext<CheckoutValues>();
  const method = useWatch({ control, name: "paymentMethod" });
  return (
    <div className="ck-fields">
      <TextField name="fullName" title="ФИО" required autoComplete="name" />
      <Controller
        control={control}
        name="phone"
        render={({ field }) => (
          <PhoneField
            label="Телефон"
            required
            name={field.name}
            ref={field.ref}
            value={field.value}
            onValueChange={field.onChange}
            onBlur={field.onBlur}
            error={errors.phone?.message}
          />
        )}
      />
      <TextField
        name="email"
        type="email"
        title="Почта"
        required
        autoComplete="email"
        hint={
          method === "invoice"
            ? "Счёт придёт на эту почту"
            : method === "cash"
              ? undefined
              : "Чек придёт на эту почту"
        }
      />
    </div>
  );
}
