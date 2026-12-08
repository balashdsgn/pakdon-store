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
  onLimit?:()=>void;
}) {
  const [shown, setShown] = useState(value),
    [input, setInput] = useState<string | null>(null),
    [direction, setDirection] = useState(1);
  const number = useRef(value),
    last = useRef(value),
    active = useRef(false),
    debounce = useRef<ReturnType<typeof setTimeout> | null>(null),
    field = useRef<HTMLInputElement>(null),
    display = useRef<HTMLButtonElement>(null),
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
      if (next === number.current) return false;
      number.current = next;
      setShown(next);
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
    if (save && /^\d+$/.test(input)) {
      if (Number(input)>max) onLimit?.();
      const next = Math.max(1, Math.min(max, Number(input)));
      number.current = next;
      setShown(next);
      flush();
    }
    setInput(null);
    display.current?.focus({ preventScroll: true });
  }
  return (
    <div className={`stepper stepper--${variant}${light ? " light" : ""}`}>
      <button type="button" aria-label="Уменьшить количество" {...keys(-1)}>
        <Icon name="minus" size={20} />
      </button>
      {editable && input !== null ? (
        <input
          ref={field}
          aria-label="Количество упаковок"
          inputMode="numeric"
          value={input}
          onChange={(e) =>
            setInput(e.target.value.replace(/\D/g, "").slice(0, 8))
          }
          onBlur={() => end(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === "Escape") {
              e.preventDefault();
              end(e.key === "Enter");
            }
          }}
        />
      ) : editable ? (
        <button
          ref={display}
          type="button"
          className="step-count"
          aria-label={"Изменить количество, " + shown}
          onClick={() => {
            setInput(String(shown));
            requestAnimationFrame(() => {
              field.current?.focus();
              field.current?.select();
            });
          }}
        >
          {shown.toLocaleString("ru-RU")} {label}
        </button>
      ) : (
        <span aria-live="polite" className="step-count">
          <i key={shown} data-direction={direction}>
            {shown.toLocaleString("ru-RU")}
          </i>{" "}
          {label}
        </span>
      )}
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
