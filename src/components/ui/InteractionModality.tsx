"use client";
import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";

export function InteractionModality() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    document.documentElement.dataset.page = pathname.split("/")[1] || "home";
  }, [pathname]);
  useEffect(() => {
    const root = document.documentElement;
    const keyboard = (event: KeyboardEvent) => {
      if (
        ["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
          event.key,
        )
      )
        root.dataset.input = "keyboard";
    };
    const pointer = () => {
      root.dataset.input = "pointer";
    };
    const linkOrigin = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !(event.target instanceof Element))
        return;
      const link = event.target.closest<HTMLElement>(
        ".crumbs a,.footer-tel,.footer-legal a,.footer-link,.nav-phones a,.ed-prose a,.plain-link",
      );
      if (
        !link ||
        (event.relatedTarget instanceof Node &&
          link.contains(event.relatedTarget))
      )
        return;
      const rect = link.getBoundingClientRect();
      link.style.setProperty(
        "--underline-origin",
        Math.max(0, Math.min(rect.width, event.clientX - rect.left)) + "px",
      );
    };
    // Desktop: horizontal chip rows can be dragged with the mouse.
    const dragScroll = (down: PointerEvent) => {
      if (down.pointerType !== "mouse" || down.button !== 0) return;
      const row =
        down.target instanceof Element
          ? down.target.closest<HTMLElement>(".filters-row,.ed-filterbar,.storefront-tiles")
          : null;
      if (!row || row.scrollWidth <= row.clientWidth) return;
      const startX = down.clientX,
        startLeft = row.scrollLeft;
      let moved = false;
      const move = (e: PointerEvent) => {
        const dx = e.clientX - startX;
        if (!moved && Math.abs(dx) < 5) return;
        if (!moved) {
          moved = true;
          row.dataset.dragging = "true";
        }
        row.scrollLeft = startLeft - dx;
      };
      const up = () => {
        removeEventListener("pointermove", move);
        removeEventListener("pointerup", up);
        removeEventListener("pointercancel", up);
        delete row.dataset.dragging;
        // A drag must not also press the chip under the cursor.
        if (!moved) return;
        const swallow = (e: MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
        };
        addEventListener("click", swallow, { capture: true, once: true });
        setTimeout(() => removeEventListener("click", swallow, true), 0);
      };
      addEventListener("pointermove", move);
      addEventListener("pointerup", up);
      addEventListener("pointercancel", up);
    };
    document.addEventListener("keydown", keyboard, true);
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("pointerdown", dragScroll);
    document.addEventListener("pointerover", linkOrigin);
    document.addEventListener("pointerout", linkOrigin);
    return () => {
      document.removeEventListener("keydown", keyboard, true);
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("pointerdown", dragScroll);
      document.removeEventListener("pointerover", linkOrigin);
      document.removeEventListener("pointerout", linkOrigin);
    };
  }, []);
  return null;
}
