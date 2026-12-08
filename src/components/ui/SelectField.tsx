"use client";
import { useState } from "react";
import { Select } from "radix-ui";
import { Overlay, useSmallScreen } from "./Overlay";
import { Icon } from "./Icon";
type Choice = { value: string; label: string };
export function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Choice[];
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false),
    mobile = useSmallScreen();
  const body = (
    <>
      <small>{label}</small>
      <strong>{options.find((o) => o.value === value)?.label ?? value}</strong>
      <Icon name="down" size={14} />
    </>
  );
  if (mobile)
    return (
      <>
        <button
          type="button"
          className="field select-field"
          onClick={() => setOpen(true)}
        >
          {body}
        </button>
        <Overlay open={open} onClose={() => setOpen(false)} title={label}>
          {options.map((o) => (
            <button
              type="button"
              className={"option " + (value === o.value ? "selected" : "")}
              key={o.value}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              {o.label}
            </button>
          ))}
        </Overlay>
      </>
    );
  return (
    <Select.Root value={value} onValueChange={onChange}>
      <Select.Trigger aria-label={label} className="field select-field">
        {body}
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          className="select-popup"
          position="popper"
          sideOffset={4}
        >
          <Select.Viewport>
            {options.map((o) => (
              <Select.Item key={o.value} value={o.value} className="option">
                <Select.ItemText>{o.label}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
