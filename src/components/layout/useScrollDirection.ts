"use client";
import { useEffect, type RefObject } from "react";
export function useScrollDirection(
  ref: RefObject<HTMLElement | null>,
  locked: boolean,
) {
  useEffect(() => {
    const header = ref.current,
      root = document.documentElement;
    if (!header) return;
    const tools = header.querySelector<HTMLElement>(".mobile-tools");
    let last = window.scrollY,
      raf = 0;
    function measure() {
      if (!header) return;
      const height = header.offsetHeight;
      const top =
        tools && tools.offsetHeight
          ? tools.offsetHeight +
            tools.offsetTop +
            parseFloat(getComputedStyle(tools.parentElement!).rowGap || "0")
          : 0;
      root.style.setProperty("--head-h", height + "px");
      root.style.setProperty("--head-top-h", top + "px");
    }
    function sync() {
      raf = 0;
      const y = window.scrollY,
        max = root.scrollHeight - window.innerHeight;
      if (y < 0 || y > max + 1) return;
      header!.classList.toggle("scrolled", y > 4);
      const full =
        locked ||
        y < header!.offsetHeight ||
        !tools?.offsetHeight ||
        document.querySelector('[role="dialog"][data-state="open"]') ||
        root.dataset.search === "open" ||
        document.activeElement?.matches(
          "input,textarea,[contenteditable=true]",
        );
      if (full) {
        root.dataset.head = "full";
        last = y;
      } else if (Math.abs(y - last) > 8) {
        root.dataset.head = y > last ? "compact" : "full";
        last = y;
      }
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };
    const ob = new ResizeObserver(() => {
      measure();
      queue();
    });
    ob.observe(header);
    if (tools) ob.observe(tools);
    measure();
    sync();
    window.addEventListener("scroll", queue, { passive: true });
    document.addEventListener("focusin", queue);
    return () => {
      ob.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      document.removeEventListener("focusin", queue);
    };
  }, [ref, locked]);
}
