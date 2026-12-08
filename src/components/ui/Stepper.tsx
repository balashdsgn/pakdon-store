"use client";
import { Icon } from "./Icon";
export function Stepper({
  value,
  onChange,
  label = "уп.",
  light = false,
}: {
  value: number;
  onChange: (n: number) => void;
  label?: string;
  light?: boolean;
}) {
  return (
    <div className={"stepper " + (light ? "light" : "")}>
      <button
        type="button"
        aria-label="Уменьшить количество"
        onClick={() => onChange(Math.max(0, value - 1))}
      >
        <Icon name="minus" size={16} />
      </button>
      <span aria-live="polite">
        {value.toLocaleString("ru-RU")} {label}
      </span>
      <button
        type="button"
        aria-label="Увеличить количество"
        onClick={() => onChange(value + 1)}
      >
        <Icon name="plus" size={16} />
      </button>
    </div>
  );
}
