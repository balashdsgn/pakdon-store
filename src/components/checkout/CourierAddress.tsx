"use client";
import { useId, useState, type KeyboardEvent } from "react";
import { useController, useFormContext } from "react-hook-form";
import { Field } from "@/components/ui";
import type { CheckoutValues } from "@/lib/schemas/checkout";

export default function CourierAddress({
  suggestions,
}: {
  suggestions: { address: string }[];
}) {
  const { control } = useFormContext<CheckoutValues>();
  const { field, fieldState } = useController({ control, name: "address" });
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const query = field.value.trim().toLocaleLowerCase("ru");
  const matches = suggestions.filter(
    (s) => !query || s.address.toLocaleLowerCase("ru").includes(query),
  );
  const expanded = open && matches.length > 0;
  function choose(value: string) {
    field.onChange(value);
    setOpen(false);
    setActive(-1);
  }
  function keyboard(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
      setActive(-1);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!matches.length) return;
      e.preventDefault();
      const direction = e.key === "ArrowDown" ? 1 : -1;
      setOpen(true);
      setActive((a) =>
        a < 0 && direction < 0
          ? matches.length - 1
          : (a + direction + matches.length) % matches.length,
      );
    } else if (e.key === "Enter" && expanded && active >= 0) {
      e.preventDefault();
      const item = matches[active];
      if (item) choose(item.address);
    }
  }
  return (
    <div className="ck-address-combo">
      <Field
        {...field}
        label="Адрес доставки"
        required
        error={fieldState.error?.message}
        role="combobox"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-controls={listId}
        aria-expanded={expanded}
        aria-activedescendant={
          expanded && active >= 0 ? listId + "-" + active : undefined
        }
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => {
          field.onBlur();
          setOpen(false);
          setActive(-1);
        }}
        onChange={(e) => {
          field.onChange(e);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={keyboard}
      />
      <div
        id={listId}
        role="listbox"
        aria-label="Подсказки адреса"
        hidden={!expanded}
        className="ck-address-options scroll-area"
      >
        {matches.map((s, i) => (
          <button
            key={s.address}
            id={listId + "-" + i}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={i === active}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => choose(s.address)}
          >
            {s.address}
          </button>
        ))}
      </div>
    </div>
  );
}
