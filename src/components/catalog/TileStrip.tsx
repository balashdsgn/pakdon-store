"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { IconButton } from "@/components/ui";
export function TileStrip({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null),
    [edge, setEdge] = useState({ start: true, end: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () =>
      setEdge({
        start: el.scrollLeft <= 1,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1,
      });
    sync();
    el.addEventListener("scroll", sync, { passive: true });
    const ob = new ResizeObserver(sync);
    ob.observe(el);
    return () => {
      ob.disconnect();
      el.removeEventListener("scroll", sync);
    };
  }, []);
  function move(dir: number) {
    const el = ref.current;
    if (el)
      el.scrollBy({
        left: dir * el.clientWidth * 0.9,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }
  return (
    <div className="tile-wrap" data-start={edge.start} data-end={edge.end}>
      <nav
        ref={ref}
        className="tile-window bleed-scroll"
        data-edge-ok=""
        aria-label="Категории товаров"
      >
        {children}
      </nav>
      <div className="tile-controls">
        <IconButton
          icon="left"
          label="Предыдущие категории"
          disabled={edge.start}
          aria-disabled={edge.start}
          onClick={() => move(-1)}
        />
        <IconButton
          icon="right"
          label="Следующие категории"
          disabled={edge.end}
          aria-disabled={edge.end}
          onClick={() => move(1)}
        />
      </div>
    </div>
  );
}
