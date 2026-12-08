"use client";
import { Checkbox as Primitive } from "radix-ui";
import { useId, type ReactNode, type ComponentPropsWithRef } from "react";
import { FieldMessage } from "./Field";

type CheckboxProps = Omit<
  ComponentPropsWithRef<typeof Primitive.Root>,
  "onCheckedChange" | "children"
> & {
  label: ReactNode;
  error?: string;
  onCheckedChange?: (checked: boolean) => void;
};

export function Checkbox({
  id,
  label,
  error,
  onCheckedChange,
  ...props
}: CheckboxProps) {
  const localId = useId();
  const controlId = id ?? localId;
  return (
    <div className="form-control">
      <div className="form-check">
        <Primitive.Root
          {...props}
          id={controlId}
          className="form-check-box"
          data-ui="checkbox"
          aria-invalid={!!error}
          aria-describedby={
            error ? controlId + "-error" : props["aria-describedby"]
          }
          onCheckedChange={(checked) => onCheckedChange?.(checked === true)}
        >
          <Primitive.Indicator
            forceMount
            className="form-check-mark"
            aria-hidden="true"
          >
            <svg viewBox="0 0 20 20" fill="none" focusable="false">
              <path
                d="m3.75 10 4 4.25L16.25 5.75"
                pathLength="1"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Primitive.Indicator>
        </Primitive.Root>
        <label htmlFor={controlId}>{label}</label>
      </div>
      <FieldMessage id={controlId + "-error"} error={error} />
    </div>
  );
}
