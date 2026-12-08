"use client";
import { memo, useLayoutEffect, useRef, useState, type ReactNode } from "react";

// During fade-out keep the previous fields mounted and registered with RHF.
const MethodFields = memo(
  function MethodFields({
    children,
  }: {
    children: ReactNode;
    frozen: boolean;
  }) {
    return <>{children}</>;
  },
  (previous, next) => next.frozen || previous.children === next.children,
);

export function MethodContent({
  method,
  children,
}: {
  method: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const fields = useRef<HTMLDivElement>(null);
  const switching = useRef(false);
  const [shown, setShown] = useState(method);

  useLayoutEffect(() => {
    const outer = box.current,
      inner = fields.current;
    if (!outer || !inner) return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !outer.animate
    ) {
      outer.style.height = "";
      inner.style.opacity = "";
      delete outer.dataset.motion;
      switching.current = false;
      if (shown !== method) setShown(method);
      return;
    }
    const style = getComputedStyle(outer);
    const easeOut = style.getPropertyValue("--ease-out").trim();
    const easeSize = style.getPropertyValue("--ease-in-out").trim();
    const animations: Animation[] = [];
    let cancelled = false;
    function play(
      el: HTMLElement,
      frames: Keyframe[],
      duration: number,
      easing: string,
    ) {
      const animation = el.animate(frames, {
        duration,
        easing,
        fill: "forwards",
      });
      animations.push(animation);
      return animation.finished.catch(() => undefined);
    }
    async function switchView(outer: HTMLElement, inner: HTMLElement) {
      if (method !== shown) {
        switching.current = true;
        outer.style.height = outer.getBoundingClientRect().height + "px";
        outer.dataset.motion = "out";
        await play(
          inner,
          [{ opacity: getComputedStyle(inner).opacity }, { opacity: 0 }],
          90,
          easeOut,
        );
        if (!cancelled) setShown(method);
        return;
      }
      if (!switching.current) return;
      const from = outer.getBoundingClientRect().height;
      const to = inner.getBoundingClientRect().height;
      outer.dataset.motion = "size";
      inner.style.opacity = "0";
      await play(
        outer,
        [{ height: from + "px" }, { height: to + "px" }],
        // Faster overall switch (~440 ms instead of ~600 ms).
        Math.min(220, 120 + Math.abs(to - from) / 4),
        easeSize,
      );
      if (cancelled) return;
      outer.style.height = "";
      animations[0]?.cancel();
      outer.dataset.motion = "in";
      await play(
        inner,
        [
          { opacity: 0, transform: "translateY(0.25rem)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        150,
        easeOut,
      );
      if (cancelled) return;
      switching.current = false;
      inner.style.opacity = "";
      delete outer.dataset.motion;
      for (const animation of animations) animation.cancel();
    }
    void switchView(outer, inner);
    return () => {
      cancelled = true;
      if (switching.current) {
        outer.style.height = outer.getBoundingClientRect().height + "px";
        inner.style.opacity = getComputedStyle(inner).opacity;
      }
      for (const animation of animations) animation.cancel();
    };
  }, [method, shown]);

  return (
    <div ref={box} className="ck-method-transition" data-shown={shown}>
      <div ref={fields} className="ck-fields">
        <MethodFields frozen={method !== shown}>{children}</MethodFields>
      </div>
    </div>
  );
}
