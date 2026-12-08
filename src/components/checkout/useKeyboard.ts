"use client";
import { useEffect, useState } from "react";

export function useKeyboard() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let frame = 0;
    function update() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const editing = document.activeElement?.matches(
          "textarea, input:not([type=checkbox]):not([type=radio]), [contenteditable=true]",
        );
        setShown(!!editing && viewport!.height < window.innerHeight * 0.75);
      });
    }
    update();
    viewport.addEventListener("resize", update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
    };
  }, []);
  return shown;
}
