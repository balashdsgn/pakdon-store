"use client";
import { useLayoutEffect, type RefObject } from "react";

/** The search row stays visible while the top row follows the actual scroll distance. */
export function useScrollDirection(
  ref: RefObject<HTMLElement | null>,
  locked: boolean,
) {
  useLayoutEffect(() => {
    const header = ref.current;
    const tools = header?.querySelector<HTMLElement>(".mobile-tools");
    if (!header || !tools) return;
    const root = document.documentElement;
    let previous = Math.max(0, window.scrollY),
      offset = 0,
      limit = 0;
    let frame = 0,
      timer: ReturnType<typeof setTimeout>;
    function render(value: number, snap = false) {
      offset = Math.max(0, Math.min(value, limit));
      root.dataset.head = limit && offset === limit ? "compact" : "full";
      root.toggleAttribute("data-head-snap", snap);
      root.style.setProperty("--head-offset", offset + "px");
      root.style.setProperty(
        "--head-progress",
        String(limit ? offset / limit : 0),
      );
    }
    function pinned() {
      return (
        locked ||
        root.dataset.search === "open" ||
        !!document.querySelector('[role="dialog"][data-state="open"]') ||
        !!document.activeElement?.matches(
          "input,textarea,[contenteditable=true]",
        )
      );
    }
    function update() {
      frame = 0;
      const y = Math.max(
        0,
        Math.min(window.scrollY, root.scrollHeight - window.innerHeight),
      );
      header?.classList.toggle("scrolled", y > 4);
      render(pinned() || !y ? 0 : offset + y - previous);
      previous = y;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (offset > 0 && offset < limit)
          render(!pinned() && offset >= limit / 2 ? limit : 0, true);
      }, 120);
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function measure() {
      if (!header || !tools) return;
      limit = tools.offsetHeight
        ? tools.offsetTop +
          tools.offsetHeight +
          parseFloat(getComputedStyle(tools.parentElement!).rowGap || "0")
        : 0;
      root.style.setProperty("--head-h", header.offsetHeight + "px");
      root.style.setProperty("--head-top-h", limit + "px");
      render(offset);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(tools);
    measure();
    render(0, locked);
    window.addEventListener("scroll", queue, { passive: true });
    document.addEventListener("focusin", queue);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      document.removeEventListener("focusin", queue);
    };
  }, [ref, locked]);
}
