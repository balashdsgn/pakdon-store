"use client";
import type { ComponentPropsWithRef } from "react";
import { accessibility, FieldMessage, useFieldIds } from "./Field";
import { Icon } from "./Icon";

export function TransitionField({
  label,
  filledLabel = label,
  value,
  error,
  id,
  className = "",
  ...props
}: Omit<ComponentPropsWithRef<"button">, "value" | "type"> & {
  label: string;
  filledLabel?: string;
  value?: string;
  error?: string;
}) {
  const { fieldId, descriptionId } = useFieldIds(id);
  return (
    <div className="form-control">
      <button
        type="button"
        aria-haspopup="dialog"
        {...props}
        {...accessibility(
          fieldId,
          descriptionId,
          props["aria-describedby"],
          error,
        )}
        className={("form-select form-transition " + className).trim()}
        data-filled={!!value}
        data-error={!!error}
      >
        <span className="form-field-label">{value ? filledLabel : label}</span>
        {value && <span className="form-select-value">{value}</span>}
        <Icon name="chevron" size={20} />
      </button>
      <FieldMessage id={descriptionId} error={error} />
    </div>
  );
}
