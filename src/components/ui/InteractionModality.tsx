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
    const glow = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !(event.target instanceof Element))
        return;
      const button = event.target.closest<HTMLElement>(
        ".btn.primary:not(:disabled)",
      );
      if (!button) return;
      const box = button.getBoundingClientRect();
      button.style.setProperty(
        "--pointer-x",
        ((event.clientX - box.left) / box.width) * 100 + "%",
      );
      button.style.setProperty(
        "--pointer-y",
        ((event.clientY - box.top) / box.height) * 100 + "%",
      );
    };
    document.addEventListener("keydown", keyboard, true);
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("pointermove", glow, { passive: true });
    return () => {
      document.removeEventListener("keydown", keyboard, true);
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("pointermove", glow);
    };
  }, []);
  return null;
}
