"use client";
import { useState, type ComponentPropsWithRef } from "react";
import { IMaskInput } from "react-imask";
import { FieldShell, accessibility, useFieldIds, type Common } from "./Field";
type PhoneProps = Common &
  Pick<
    ComponentPropsWithRef<"input">,
    "id" | "ref" | "onBlur" | "name" | "disabled" | "required"
  > & {
    value: string;
    onValueChange: (value: string) => void;
  };

export function PhoneField({
  id,
  ref,
  label,
  error,
  hint,
  value,
  onValueChange,
  onBlur,
  ...props
}: PhoneProps) {
  const ids = useFieldIds(id);
  const [focused, setFocused] = useState(false);
  return (
    <FieldShell {...ids} label={label} error={error} hint={hint}>
      <IMaskInput
        {...props}
        {...accessibility(
          ids.fieldId,
          ids.descriptionId,
          undefined,
          error,
          hint,
        )}
        inputRef={ref}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        mask="+{7} (000) 000 00 00"
        lazy={!focused}
        value={value}
        placeholder="+7 (___) ___ __ __"
        data-empty={!value}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        onAccept={(masked: string) => {
          const digits = masked.replace(/\D/g, "");
          const lastDigit = masked.search(/\d(?!.*\d)/);
          onValueChange(
            digits.length > 1 ? masked.slice(0, lastDigit + 1) : "",
          );
        }}
      />
    </FieldShell>
  );
}
