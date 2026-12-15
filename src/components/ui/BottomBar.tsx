"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";

// A product can sit over another product or checkout. Closing the top layer
// must restore the remaining bar's safe area before the next paint.
function syncBottomBar() {
  const bar = [
    ...document.querySelectorAll<HTMLElement>(".bottom-bar"),
  ].findLast((el) => el.offsetHeight > 0 && !el.closest("[inert]"));
  if (!bar) {
    document.body.style.removeProperty("--bottom-bar-h");
    return;
  }
  document.body.style.setProperty(
    "--bottom-bar-h",
    bar.getBoundingClientRect().height /
      parseFloat(getComputedStyle(document.documentElement).fontSize) +
      "rem",
  );
}

export function BottomBar({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ob = new ResizeObserver(syncBottomBar);
    ob.observe(el);
    syncBottomBar();
    return () => {
      ob.disconnect();
      queueMicrotask(syncBottomBar);
    };
  }, []);
  return (
    <div ref={ref} className={"bottom-bar " + className}>
      {children}
    </div>
  );
}
