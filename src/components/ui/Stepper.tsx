"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { usePressRepeat } from "./usePressRepeat";
export function Stepper({
  value,
  onChange,
  label = "уп.",
  light = false,
  variant = "card",
  editable = false,
  step = 1,
  max = 999,
  onLimit,
}: {
  value: number;
  onChange: (n: number) => void;
  label?: string;
  light?: boolean;
  variant?: "card" | "bar" | "line";
  editable?: boolean;
  step?: number;
  max?: number;
  onLimit?: () => void;
}) {
  const [shown, setShown] = useState(value),
    [input, setInput] = useState<string | null>(null),
    [direction, setDirection] = useState(1);
  const number = useRef(value),
    last = useRef(value),
    active = useRef(false),
    debounce = useRef<ReturnType<typeof setTimeout> | null>(null),
    field = useRef<HTMLInputElement>(null),
    cancelBlur = useRef(false),
    change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  }, [onChange]);
  useEffect(() => {
    if (!active.current) {
      last.current = value;
      number.current = value;
      setShown(value);
    }
  }, [value]);
  function flush() {
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = null;
    if (last.current !== number.current) {
      last.current = number.current;
      change.current(number.current);
    }
  }
  const keys = usePressRepeat(
    (dir, held) => {
      active.current = true;
      const next = Math.max(
        held ? step : 0,
        Math.min(max, number.current + dir * step),
      );
      if (dir > 0 && next === max && number.current !== max) {
        navigator.vibrate?.(10);
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
          field.current?.parentElement?.animate(
            [
              { transform: "scale(1)" },
              { transform: "scale(1.05)" },
              { transform: "scale(1)" },
            ],
            { duration: 160 },
          );
      }
      if (next === number.current) return false;
      number.current = next;
      // Reaching zero removes the line: the control morphs back into the
      // button, so it keeps showing 1 instead of flashing "0".
      setShown(Math.max(1, next));
      setDirection(dir);
      if (debounce.current) clearTimeout(debounce.current);
      debounce.current = setTimeout(flush, 100);
      return true;
    },
    () => {
      flush();
      active.current = false;
    },
  );
  function end(save: boolean) {
    if (input === null) return;
    if (save && /^\d*$/.test(input)) {
      if (Number(input) > max) onLimit?.();
      const next = Math.max(0, Math.min(max, Number(input)));
      number.current = next;
      setShown(next);
      flush();
    }
    setInput(null);
  }
  return (
    <div className={`stepper stepper--${variant}${light ? " light" : ""}`}>
      <button type="button" aria-label="Уменьшить количество" {...keys(-1)}>
        <Icon name="minus" size={20} />
      </button>
      {editable && (
        <label className="editable-count">
          <input
            ref={field}
            aria-label="Количество упаковок"
            inputMode="numeric"
            pattern="[0-9]*"
            style={{ width: Math.max(2, String(input ?? shown).length) + "ch" }}
            value={input ?? String(shown)}
            onFocus={(e) => {
              setInput(String(number.current));
              e.currentTarget.select();
            }}
            onChange={(e) =>
              setInput(e.target.value.replace(/\D/g, "").slice(0, 8))
            }
            onBlur={() => {
              end(!cancelBlur.current);
              cancelBlur.current = false;
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" || e.key === "Enter") {
                e.preventDefault();
                cancelBlur.current = e.key === "Escape";
                e.currentTarget.blur();
              } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault();
                const delta =
                  (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1);
                setInput(
                  String(
                    Math.max(0, Math.min(max, Number(input ?? shown) + delta)),
                  ),
                );
              }
            }}
          />
          <span aria-hidden="true">{label}</span>
        </label>
      )}
      <span
        aria-live="polite"
        className={"step-count" + (editable ? " coarse-count" : "")}
      >
        <i key={shown} data-direction={direction}>
          {shown.toLocaleString("ru-RU")}
        </i>{" "}
        {label}
      </span>
      <button
        type="button"
        aria-label="Увеличить количество"
        aria-disabled={shown >= max}
        {...keys(1)}
      >
        <Icon name="plus" size={20} />
      </button>
    </div>
  );
}
