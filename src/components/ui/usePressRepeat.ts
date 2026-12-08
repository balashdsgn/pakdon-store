"use client";
import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

/** A short press commits once on release. Long press owns its own repeat clock, including for keyboards. */
export function usePressRepeat(
  tick: (direction: number, held: boolean) => boolean,
  finish: () => void,
) {
  const handlers = useRef({ tick, finish }),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    direction = useRef(0),
    repeated = useRef(false);
  useEffect(() => {
    handlers.current = { tick, finish };
  }, [tick, finish]);
  function stop(short: boolean) {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    if (!direction.current) return;
    if (short && !repeated.current)
      handlers.current.tick(direction.current, false);
    direction.current = 0;
    handlers.current.finish();
  }
  useEffect(() => {
    const cancel = () => stop(false),
      visibility = () => {
        if (document.hidden) cancel();
      };
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancel();
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const start = (dir: number) => {
    if (direction.current) return;
    direction.current = dir;
    repeated.current = false;
    let repeats = 0;
    function next() {
      repeated.current = true;
      const moved = handlers.current.tick(dir, true);
      if (moved && direction.current)
        timer.current = setTimeout(next, Math.max(45, 220 * 0.86 ** repeats++));
      else handlers.current.finish();
    }
    timer.current = setTimeout(next, 400);
  };
  return (dir: number) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 || !e.isPrimary) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      start(dir);
    },
    onPointerUp: () => stop(true),
    onPointerCancel: () => stop(false),
    onLostPointerCapture: () => stop(false),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!e.repeat) start(dir);
      }
    },
    onKeyUp: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        stop(true);
      }
    },
    onClick: (e: { detail: number }) => {
      if (!e.detail && !direction.current) {
        handlers.current.tick(dir, false);
        handlers.current.finish();
      }
    },
  });
}
