"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
const loadPopover = () => import("./SortPopover");
const SortPopover = dynamic(loadPopover, { ssr: false });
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
  const [desktopReady, setDesktopReady] = useState(false);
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
      onPointerEnter={
        small
          ? undefined
          : () => {
              void loadPopover();
            }
      }
      onFocus={
        small
          ? undefined
          : () => {
              void loadPopover();
            }
      }
      onClick={
        small || !desktopReady
          ? () => {
              if (!small) setDesktopReady(true);
              setOpen(true);
            }
          : undefined
      }
    >
      {/* The mockup's own icon; the button fills when a sort is chosen. */}
      <span className="sort-symbol" aria-hidden="true">
        <Icon name="sort" />
      </span>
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
  if (!desktopReady) return trigger;
  return (
    <SortPopover open={open} setOpen={setOpen} trigger={trigger} list={list} />
  );
}
