"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
export type ToastOptions = {
  tone?: "danger" | "normal";
  action?: { label: string; onClick: () => void };
  duration?: number;
};
export type ToastItem = ToastOptions & { id: number; message: string };
export function Toast({
  item,
  dismiss,
}: {
  item: ToastItem;
  dismiss: (id: number) => void;
}) {
  const reduced = useReducedMotion(),
    duration = item.duration ?? (item.action ? 5000 : 2500),
    remaining = useRef(duration),
    [hover, setHover] = useState(false),
    [held, setHeld] = useState(false),
    [hidden, setHidden] = useState(false),
    [focused, setFocused] = useState(false),
    point = useRef<{ x: number; y: number } | null>(null);
  const paused = hover || held || hidden || focused;
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    if (paused) return;
    const start = performance.now(),
      timer = setTimeout(() => dismiss(item.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(
        0,
        remaining.current - performance.now() + start,
      );
    };
  }, [item.id, paused, dismiss]);
  return (
    <m.div
      role="status"
      className="toast"
      data-tone={item.tone}
      data-undo={item.action?.label === "Отменить"}
      initial={{ opacity: 0, y: reduced ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: reduced ? 1 : 0.96 }}
      transition={{ duration: reduced ? 0 : 0.18 }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPointerDown={(e) => {
        point.current = { x: e.clientX, y: e.clientY };
        setHeld(true);
      }}
      onPointerCancel={() => {
        point.current = null;
        setHeld(false);
      }}
      onPointerUp={(e) => {
        const p = point.current;
        setHeld(false);
        if (p && (Math.abs(e.clientX - p.x) > 34 || e.clientY - p.y > 32))
          dismiss(item.id);
        point.current = null;
      }}
    >
      <span>{item.message}</span>
      {item.action && (
        <>
          <button
            type="button"
            onClick={() => {
              item.action?.onClick();
              dismiss(item.id);
            }}
          >
            {item.action.label}
          </button>
          <i
            aria-hidden="true"
            className="toast-time"
            style={{
              animationDuration: duration + "ms",
              animationPlayState: paused ? "paused" : "running",
            }}
          />
        </>
      )}
    </m.div>
  );
}
