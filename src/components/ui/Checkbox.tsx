"use client";
import { Checkbox as Primitive } from "radix-ui";
import { useId, type ReactNode, type ComponentPropsWithRef } from "react";
import { FieldMessage } from "./Field";
import { Icon } from "./Icon";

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
          aria-invalid={!!error}
          aria-describedby={
            error ? controlId + "-error" : props["aria-describedby"]
          }
          onCheckedChange={(checked) => onCheckedChange?.(checked === true)}
        >
          <Primitive.Indicator className="form-check-mark">
            <Icon name="check" size={20} />
          </Primitive.Indicator>
        </Primitive.Root>
        <label htmlFor={controlId}>{label}</label>
      </div>
      <FieldMessage id={controlId + "-error"} error={error} />
    </div>
  );
}
