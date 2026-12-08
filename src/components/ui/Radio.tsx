"use client";
import { RadioGroup as Primitive } from "radix-ui";
import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import "@/styles/form-controls.css";

export function RadioGroup({
  label,
  ...props
}: ComponentPropsWithRef<typeof Primitive.Root> & { label: string }) {
  return <Primitive.Root {...props} aria-label={label} />;
}

export function Radio({
  id,
  value,
  children,
  className = "",
  ...props
}: ComponentPropsWithRef<typeof Primitive.Item> & { children: ReactNode }) {
  const localId = useId();
  const inputId = id ?? localId;
  return (
    <div className={"form-radio-row " + className}>
      <Primitive.Item
        {...props}
        id={inputId}
        value={value}
        className="form-radio-dot"
      >
        <Primitive.Indicator className="form-radio-indicator" />
      </Primitive.Item>
      <label htmlFor={inputId}>{children}</label>
    </div>
  );
}
