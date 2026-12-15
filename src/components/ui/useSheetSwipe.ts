"use client";
import { useEffect, useEffectEvent, type RefObject } from "react";

type ElementRef = RefObject<HTMLElement | null>;

/** Only claim a downward drag that *starts* at the top. An upward scroll,
 * horizontal gallery/row swipe or pinch stays with its original handler. */
export function useSheetSwipe(
  scrollRef: ElementRef | null,
  enabled: boolean,
  onMove: (fraction: number) => void,
  onEnd: (fraction: number, dismiss: boolean) => void,
  panelRef?: ElementRef,
) {
  const move = useEffectEvent(onMove);
  const end = useEffectEvent(onEnd);
  useEffect(() => {
    const panel = panelRef?.current ?? scrollRef?.current;
    if (!enabled || !panel) return;

    let drag: {
      x: number;
      y: number;
      started: number;
      height: number;
      distance: number;
      claimed: boolean;
    } | null = null;
    let suppressClick = false;
    function finish(event: Event) {
      const current = drag;
      drag = null;
      if (!current?.claimed) return;
      const { distance, height, started } = current;
      const speed = distance / Math.max(1, event.timeStamp - started);
      end(
        distance / height,
        !event.type.endsWith("cancel") &&
          (distance >= Math.min(128, height * 0.21) ||
            (distance > 42 && speed > 0.55)),
      );
    }
    function start(event: TouchEvent | PointerEvent) {
      suppressClick = false;
      const target = event.target;
      const touch = "touches" in event;
      if (touch && event.touches.length !== 1) {
        if (drag?.claimed) end(drag.distance / drag.height, false);
        drag = null;
        return;
      }
      if (!touch && (event.button !== 0 || !event.isPrimary)) return;
      if (
        !matchMedia("(width < 48em)").matches ||
        !(target instanceof Element) ||
        target.closest(
          "input,select,textarea,[contenteditable=true],[inert],dialog,[data-no-sheet-swipe]",
        ) ||
        (!target.closest("[data-swipe-handle]") &&
          (scrollRef?.current?.scrollTop ?? window.scrollY) > 0)
      )
        return;
      const point = touch ? event.touches[0]! : event;
      drag = {
        x: point.clientX,
        y: point.clientY,
        started: event.timeStamp,
        height: scrollRef ? panel!.clientHeight : window.innerHeight,
        distance: 0,
        claimed: false,
      };
    }
    function update(event: TouchEvent | PointerEvent) {
      if (!drag) return;
      const point = "touches" in event ? event.touches[0] : event;
      if (!point) return;
      const dx = point.clientX - drag.x;
      const dy = point.clientY - drag.y;
      if (!drag.claimed) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) return;
        if (dy <= Math.abs(dx)) {
          drag = null;
          return;
        }
        drag.claimed = suppressClick = true;
        if ("pointerId" in event) panel!.setPointerCapture(event.pointerId);
      }
      if (event.cancelable) event.preventDefault();
      drag.distance = Math.max(0, Math.min(drag.height, dy));
      move(drag.distance / drag.height);
    }
    function pointer(event: PointerEvent) {
      // The browser cancels pointer events when native touch scrolling begins.
      // Use cancellable touchmove for touch, pointer events for mouse and pen.
      if (event.pointerType === "touch") return;
      if (event.type === "pointerdown") start(event);
      else if (event.type === "pointermove") update(event);
      else finish(event);
    }
    function click(event: MouseEvent) {
      if (!suppressClick || !event.detail) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }
    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };
    panel.addEventListener("touchstart", start, { ...options, passive: true });
    panel.addEventListener("touchmove", update, { ...options, passive: false });
    panel.addEventListener("touchend", finish, options);
    panel.addEventListener("touchcancel", finish, options);
    panel.addEventListener("pointerdown", pointer, options);
    panel.addEventListener("pointermove", pointer, options);
    panel.addEventListener("pointerup", pointer, options);
    panel.addEventListener("pointercancel", pointer, options);
    panel.addEventListener("click", click, options);
    return () => controller.abort();
  }, [enabled, panelRef, scrollRef]);
}
