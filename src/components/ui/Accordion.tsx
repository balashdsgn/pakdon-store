"use client";
import { Accordion as Primitive } from "radix-ui";
import { type ReactNode } from "react";
import { Icon } from "./Icon";
import "@/styles/form-controls.css";

export function Accordion({
  title,
  children,
  defaultOpen = false,
  open,
  onOpenChange,
  id,
  className = "",
  disabled,
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  id?: string;
  className?: string;
  disabled?: boolean;
}) {
  const control =
    open === undefined
      ? { defaultValue: defaultOpen ? "item" : "" }
      : { value: open ? "item" : "" };
  return (
    <Primitive.Root
      id={id}
      type="single"
      collapsible
      {...control}
      onValueChange={(v) => onOpenChange?.(v === "item")}
      className={"form-accordion " + className}
    >
      <Primitive.Item value="item" disabled={disabled}>
        <Primitive.Header asChild>
          <h3 className="form-accordion-heading">
            <Primitive.Trigger className="form-accordion-trigger">
              {title}
              <Icon name="down" size={20} />
            </Primitive.Trigger>
          </h3>
        </Primitive.Header>
        <Primitive.Content className="form-accordion-content">
          <div>{children}</div>
        </Primitive.Content>
      </Primitive.Item>
    </Primitive.Root>
  );
}
