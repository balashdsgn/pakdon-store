"use client";
import {
  useId,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { IMaskInput } from "react-imask";
import { typo } from "@/lib/format/typo";

type Common = {
  label: string;
  hint?: string;
  error?: string;
  trailing?: ReactNode;
  highlighted?: boolean;
};

function useFieldIds(id?: string) {
  const localId = useId();
  const fieldId = id ?? localId;
  return { fieldId, descriptionId: fieldId + "-description" };
}

export function FieldMessage({
  id,
  error,
  hint,
}: {
  id: string;
  error?: string;
  hint?: string;
}) {
  const message = error || hint;
  const [last, setLast] = useState(message);
  if (message && message !== last) setLast(message);
  return (
    <div
      id={id}
      className="form-message"
      data-visible={Boolean(error || hint)}
      data-error={Boolean(error)}
      aria-live="polite"
    >
      <div aria-hidden={!message}>{last && <span>{typo(last)}</span>}</div>
    </div>
  );
}

function FieldShell({
  fieldId,
  descriptionId,
  label,
  error,
  hint,
  trailing,
  highlighted,
  children,
  multiline,
}: Common & {
  fieldId: string;
  descriptionId: string;
  children: ReactNode;
  multiline?: boolean;
}) {
  return (
    <div className="form-control">
      <div
        className="form-field"
        data-error={!!error}
        data-multiline={!!multiline}
        data-trailing={!!trailing}
        data-highlight={!!highlighted}
      >
        {children}
        <label className="form-field-label" htmlFor={fieldId}>
          {label}
        </label>
        {trailing && <span className="form-field-trailing">{trailing}</span>}
      </div>
      <FieldMessage id={descriptionId} error={error} hint={hint} />
    </div>
  );
}

function accessibility(
  id: string,
  desc: string,
  other: string | undefined,
  error?: string,
  hint?: string,
) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby":
      [other, error || hint ? desc : undefined].filter(Boolean).join(" ") ||
      undefined,
  };
}

export function Field({
  id,
  label,
  error,
  hint,
  trailing,
  highlighted,
  ...props
}: Common & Omit<ComponentPropsWithRef<"input">, "placeholder">) {
  const ids = useFieldIds(id);
  return (
    <FieldShell
      {...ids}
      label={label}
      error={error}
      hint={hint}
      trailing={trailing}
      highlighted={highlighted}
    >
      <input
        {...props}
        {...accessibility(
          ids.fieldId,
          ids.descriptionId,
          props["aria-describedby"],
          error,
          hint,
        )}
        placeholder=" "
      />
    </FieldShell>
  );
}

export function TextareaField({
  id,
  label,
  error,
  hint,
  ...props
}: Common & Omit<ComponentPropsWithRef<"textarea">, "placeholder">) {
  const ids = useFieldIds(id);
  return (
    <FieldShell {...ids} label={label} error={error} hint={hint} multiline>
      <textarea
        {...props}
        {...accessibility(
          ids.fieldId,
          ids.descriptionId,
          props["aria-describedby"],
          error,
          hint,
        )}
        placeholder=" "
      />
    </FieldShell>
  );
}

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
        mask="+{7} (000) 000-00-00"
        lazy={!focused}
        value={value}
        placeholder=" "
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
