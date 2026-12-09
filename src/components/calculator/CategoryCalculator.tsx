"use client";
import Link from "@/components/ui/StoreLink";
import { lazy, Suspense, useEffect, useRef } from "react";
import "@/styles/calculator.css";

// Keep the server-rendered form visible. Hydrate it when the shopper approaches it.
let allowHydration: () => void;
const approaching = new Promise<void>((resolve) => {
  allowHydration = resolve;
});
const Calculator = lazy(async () => {
  if (typeof document !== "undefined") await approaching;
  const { BagCalculator } = await import("./BagCalculator");
  return { default: BagCalculator };
});

export function CategoryCalculator() {
  const section = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!section.current || !("IntersectionObserver" in window)) {
      allowHydration();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          allowHydration();
          observer.disconnect();
        }
      },
      { rootMargin: "1500px 0px" },
    );
    observer.observe(section.current);
    // App Router transitions may hydrate this boundary even when it is offscreen.
    // Release it before a click, keyboard navigation or browser back/forward.
    const options = { capture: true, once: true };
    window.addEventListener("pointerdown", allowHydration, options);
    window.addEventListener("keydown", allowHydration, options);
    window.addEventListener("popstate", allowHydration, options);
    return () => {
      observer.disconnect();
      window.removeEventListener("pointerdown", allowHydration, true);
      window.removeEventListener("keydown", allowHydration, true);
      window.removeEventListener("popstate", allowHydration, true);
    };
  }, []);

  return (
    <div
      className="section"
      ref={section}
      onFocusCapture={allowHydration}
      onPointerDownCapture={allowHydration}
    >
      <Suspense
        fallback={
          <Link href="/calculator" prefetch={false}>
            Калькулятор пакетов ВПП
          </Link>
        }
      >
        <Calculator />
      </Suspense>
    </div>
  );
}
