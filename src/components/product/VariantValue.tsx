"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Keep the previous value in place while it fades, then animate to the measured new height. */
export function VariantValue({
  version,
  children,
  className = "",
}: {
  version: string;
  children: ReactNode;
  className?: string;
}) {
  const [display, setDisplay] = useState({ version, node: children });
  const shown = display.version;
  const pending = useRef(children);
  const holder = useRef<HTMLDivElement>(null),
    body = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    pending.current = children;
  }, [children, shown, version]);
  useLayoutEffect(() => {
    const box = holder.current,
      surface = body.current;
    if (!box || !surface) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      box.style.removeProperty("height");
      if (shown !== version) setDisplay({ version, node: pending.current });
      return;
    }
    const ease = "cubic-bezier(.45,0,.24,1)";
    if (shown !== version) {
      box.style.height = box.getBoundingClientRect().height + "px";
      const fading = surface.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 120,
        fill: "both",
      });
      fading.finished.then(
        () => setDisplay({ version, node: pending.current }),
        () => {},
      );
      return () => fading.cancel();
    }
    if (!box.style.height) return;
    const start = parseFloat(box.style.height),
      end = surface.getBoundingClientRect().height;
    box.style.height = end + "px";
    const changing = Math.abs(start - end) > 0.5;
    const grow = box.animate(
      [{ height: start + "px" }, { height: end + "px" }],
      { duration: changing ? 280 : 0, easing: ease },
    );
    const reveal = surface.animate(
      [
        { opacity: 0, transform: "translateY(.25rem)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      {
        duration: 200,
        delay: changing ? 280 : 0,
        easing: "ease-out",
        fill: "backwards",
      },
    );
    grow.finished.then(
      () => box.style.removeProperty("height"),
      () => {},
    );
    return () => {
      grow.cancel();
      reveal.cancel();
    };
  }, [shown, version]);
  return (
    <div ref={holder} className={"variant-value " + className}>
      <div ref={body}>{shown === version ? children : display.node}</div>
    </div>
  );
}
