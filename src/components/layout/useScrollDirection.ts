"use client";
import { useLayoutEffect, type RefObject } from "react";

/**
 * Phone/tablet header: the top row (phone, profile, menu) slides away when
 * the page is scrolled down and comes back as soon as it is scrolled up.
 *
 * Earlier the header followed the finger pixel by pixel. With momentum
 * scrolling that is updated one frame late and looked jerky, so now the
 * header only switches state (after a small travel in one direction) and
 * CSS plays one smooth transition. `--head-offset` is kept for the menu.
 */
const DOWN = 12,
  UP = 8;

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
      travel = 0,
      limit = 0,
      compact = root.dataset.head === "compact",
      frame = 0;
    function set(next: boolean) {
      if (root.dataset.head && (root.dataset.head === "compact") === next)
        return;
      compact = next;
      root.dataset.head = next ? "compact" : "full";
      root.style.setProperty("--head-offset", (next ? limit : 0) + "px");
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
      if (travel > DOWN) set(true);
      else if (travel < -UP) set(false);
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
      if (compact) root.style.setProperty("--head-offset", limit + "px");
    }
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(tools);
    measure();
    if (locked || !root.dataset.head) set(false);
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
