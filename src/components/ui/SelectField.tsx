"use client";
import { useId, useRef, useState } from "react";
import { Select } from "radix-ui";
import { Overlay, useSmallScreen } from "./Overlay";
import { FieldMessage } from "./Field";
import { Icon } from "./Icon";

type Choice = { value: string; label: string };
export function SelectField({
  label,
  value,
  options,
  compactValue,
  onChange,
  error,
  disabled,
  id,
}: {
  label: string;
  value: string;
  options: readonly Choice[];
  compactValue?: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  error?: string;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const localId = useId();
  const labelId = (id ?? localId) + "-label",
    valueId = (id ?? localId) + "-value";
  const mobile = useSmallScreen();
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = options.find((opt) => opt.value === value);
  const body = (
    <>
      <span id={labelId} className="form-field-label">
        {label}
      </span>{" "}
      <span id={valueId} className="form-select-value">
        {mobile && compactValue ? compactValue : selected?.label}
      </span>
      <Icon name="down" size={20} />
    </>
  );
  const common = {
    id,
    disabled,
    ref: trigger,
    "aria-label": [label, selected?.label].filter(Boolean).join(" "),
    "aria-invalid": !!error,
    "aria-describedby": error ? labelId + "-error" : undefined,
    className: "form-select",
    "data-filled": !!selected,
    "data-error": !!error,
  };
  const display = (o: Choice) => (
    <>
      <span>{o.label}</span>
      {o.value === value && <Icon name="check" size={20} />}
    </>
  );
  // Radix reserves the empty string for clearing the selection. Index-based keys keep all public values, including an explicit «Любой вариант», selectable.
  const keyOf = (item: Choice) => String(options.indexOf(item) + 1);
  function close() {
    setOpen(false);
    requestAnimationFrame(() =>
      trigger.current?.focus({ preventScroll: true }),
    );
  }
  return (
    <div className="form-control">
      {mobile ? (
        <>
          <button
            {...common}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            {body}
          </button>
          <Overlay open={open} onClose={close} title={label}>
            <div
              className="form-select-options"
              role="group"
              aria-label={label}
            >
              {options.map((o) => (
                <button
                  key={o.value}
                  className="form-option"
                  type="button"
                  aria-pressed={o.value === value}
                  onClick={() => {
                    onChange(o.value);
                    close();
                  }}
                >
                  {display(o)}
                </button>
              ))}
            </div>
          </Overlay>
        </>
      ) : (
        <Select.Root
          value={selected ? keyOf(selected) : ""}
          onValueChange={(key) => {
            const o = options[Number(key) - 1];
            if (o) onChange(o.value);
          }}
          disabled={disabled}
        >
          <Select.Trigger {...common}>{body}</Select.Trigger>
          <Select.Portal>
            <Select.Content
              className="form-select-popup"
              position="popper"
              sideOffset={4}
              collisionPadding={8}
            >
              <Select.Viewport>
                {options.map((o) => (
                  <Select.Item
                    key={o.value}
                    value={keyOf(o)}
                    className="form-option"
                  >
                    <Select.ItemText>{o.label}</Select.ItemText>
                    <Select.ItemIndicator>
                      <Icon name="check" size={20} />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      )}
      <FieldMessage id={labelId + "-error"} error={error} />
    </div>
  );
}
