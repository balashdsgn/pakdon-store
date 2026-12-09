"use client";
import { useLayoutEffect, type RefObject } from "react";

export function useScrollDirection(
  ref: RefObject<HTMLElement | null>,
  locked: boolean,
) {
  useLayoutEffect(() => {
    const header = ref.current;
    const tools = header?.querySelector<HTMLElement>(".mobile-tools");
    if (!header || !tools) return;
    const root = document.documentElement;
    const phone = matchMedia("(max-width:767px)");
    let offset = parseFloat(root.style.getPropertyValue("--head-offset")) || 0;
    let previous = Math.max(0, window.scrollY),
      travel = 0,
      limit = 0,
      compact = root.dataset.head === "compact",
      frame = 0;
    function setOffset(value: number) {
      offset = Math.min(limit, Math.max(0, value));
      root.dataset.head =
        offset === 0 ? "full" : offset === limit ? "compact" : "partial";
      root.style.setProperty("--head-offset", offset + "px");
      root.style.setProperty(
        "--head-opacity",
        String(limit ? 1 - offset / limit : 1),
      );
      if (tools) tools.inert = limit > 0 && offset === limit;
    }
    function set(next: boolean) {
      if (root.dataset.head && (root.dataset.head === "compact") === next)
        return;
      compact = next;
      setOffset(next ? limit : 0);
    }
    function pinned() {
      return (
        locked ||
        root.dataset.search === "open" ||
        root.dataset.productSheet === "open" ||
        !!document.querySelector('[role="dialog"][data-state="open"]') ||
        !!document.activeElement?.matches(
          "input,textarea,[contenteditable=true]",
        )
      );
    }
    function update() {
      frame = 0;
      const max = root.scrollHeight - window.innerHeight;
      // Ignore iOS rubber-banding above the top and below the bottom.
      const y = Math.max(0, Math.min(window.scrollY, max));
      header?.classList.toggle("scrolled", y > 4);
      const dy = y - previous;
      previous = y;
      // Programmatic jumps (scroll restore after a product screen, anchor
      // links) are not a scroll direction: keep the header as it is.
      if (phone.matches) {
        if (
          root.dataset.productSheet === "open" ||
          location.pathname.startsWith("/product/")
        )
          return;
        if (pinned()) setOffset(0);
        else setOffset(y ? offset + dy : 0);
        return;
      }
      if (Math.abs(dy) > window.innerHeight / 2) {
        travel = 0;
        return;
      }
      if (pinned() || y <= limit) {
        travel = 0;
        set(false);
        return;
      }
      if (!dy) return;
      // Count travel in one direction; reset when the direction flips.
      travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy;
      if (travel > 12) set(true);
      else if (travel < -8) set(false);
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
      setOffset(!phone.matches && compact ? limit : offset);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(tools);
    measure();
    if (locked) setOffset(0);
    window.addEventListener("scroll", queue, { passive: true });
    document.addEventListener("focusin", queue);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      document.removeEventListener("focusin", queue);
    };
  }, [ref, locked]);
}
