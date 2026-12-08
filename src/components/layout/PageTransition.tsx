"use client";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
  rememberProductOrigin,
  restoreListScroll,
} from "@/lib/product-navigation";
export function PageTransition({ children }: { children: ReactNode }) {
  const path = usePathname(),
    previous = useRef(path);
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = path;
    if (!from.startsWith("/product/") || from === path) return;
    restoreListScroll();
    const frame = requestAnimationFrame(restoreListScroll);
    return () => cancelAnimationFrame(frame);
  }, [path]);
  return (
    <div
      className="page-transition"
      onClickCapture={(e) => {
        const a =
          e.target instanceof Element
            ? e.target.closest<HTMLAnchorElement>("a[href]")
            : null;
        if (
          a &&
          e.button === 0 &&
          !e.metaKey &&
          !e.ctrlKey &&
          !e.shiftKey &&
          !e.altKey
        )
          rememberProductOrigin(a.href);
      }}
    >
      {children}
    </div>
  );
}
