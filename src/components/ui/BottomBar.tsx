"use client";
import { useEffect, useRef, type ReactNode } from "react";
export function BottomBar({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () =>
      document.body.style.setProperty(
        "--bottom-bar-h",
        el.getBoundingClientRect().height /
          parseFloat(getComputedStyle(document.documentElement).fontSize) +
          "rem",
      );
    const ob = new ResizeObserver(sync);
    ob.observe(el);
    sync();
    return () => {
      ob.disconnect();
      document.body.style.removeProperty("--bottom-bar-h");
    };
  }, []);
  return (
    <div ref={ref} className={"bottom-bar " + className}>
      {children}
    </div>
  );
}
