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
        ".crumbs a,.footer-tel,.footer-legal a,.nav-phones a,.ed-body a,.article-copy a,.plain-link",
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
    document.addEventListener("keydown", keyboard, true);
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("pointerover", linkOrigin);
    document.addEventListener("pointerout", linkOrigin);
    return () => {
      document.removeEventListener("keydown", keyboard, true);
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("pointerover", linkOrigin);
      document.removeEventListener("pointerout", linkOrigin);
    };
  }, []);
  return null;
}
