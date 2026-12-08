"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
/** Keep the server-rendered page visible during hydration and animate only completed navigation. */
import { rememberProductOrigin } from "@/lib/product-navigation";
export function PageTransition({ children }: { children: ReactNode }) {
  const path = usePathname(),
    prev = useRef(path),
    ref = useRef<HTMLDivElement>(null),
    reduced = useReducedMotion();
  useEffect(() => {
    if (prev.current === path) return;
    prev.current = path;
    if (!reduced) {
      const anim = ref.current?.animate([{ opacity: 0.55 }, { opacity: 1 }], {
        duration: 150,
        easing: "ease-out",
      });
      return () => anim?.cancel();
    }
  }, [path, reduced]);
  return (
    <div
      ref={ref}
      className="page-transition"
      onClickCapture={(e) => {
        const el =
          e.target instanceof Element
            ? e.target.closest<HTMLAnchorElement>("a[href]")
            : null;
        if (el && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0)
          rememberProductOrigin(el.href);
      }}
    >
      {children}
    </div>
  );
}
