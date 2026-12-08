"use client";
import { useState } from "react";
import { Popover } from "radix-ui";
import { Icon } from "./Icon";
import { Overlay, useSmallScreen } from "./Overlay";

interface SortOption<T extends string> {
  value: T;
  label: string;
  direction?: "asc" | "desc";
}
export function SortControl<T extends string>({
  value,
  options,
  onChange,
  defaultValue,
}: {
  value: T;
  options: readonly SortOption<T>[];
  onChange: (value: T) => void;
  defaultValue: T;
}) {
  const small = useSmallScreen();
  const [open, setOpen] = useState(false);
  const option = options.find((item) => item.value === value) ?? options[0];
  const active = value !== defaultValue;
  const trigger = (
    <button
      type="button"
      className="catalog-sort"
      aria-label={"Сортировка: " + option?.label}
      aria-haspopup="dialog"
      aria-expanded={open}
      data-active={active}
      data-descending={option?.direction === "desc"}
      onClick={small ? () => setOpen(true) : undefined}
    >
      <span className="sort-symbol" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path className="sort-up" d="M7 18V4m-3 3 3-3 3 3" />
          <path className="sort-down" d="M17 7v13m-3-3 3 3 3-3" />
        </svg>
      </span>
      <span className="sort-caption">{option?.label}</span>
    </button>
  );
  const list = (
    <div className="sort-options">
      {options.map((item) => (
        <button
          type="button"
          key={item.value}
          aria-pressed={value === item.value}
          onClick={() => {
            onChange(item.value);
            setOpen(false);
          }}
        >
          {item.label}
          {value === item.value && <Icon name="check" size={18} />}
        </button>
      ))}
    </div>
  );
  if (small)
    return (
      <>
        {trigger}
        <Overlay title="Сортировка" open={open} onClose={() => setOpen(false)}>
          {list}
        </Overlay>
      </>
    );
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="catalog-sort-pop"
          aria-label="Сортировка"
          sideOffset={6}
          collisionPadding={12}
          align="start"
        >
          {list}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
