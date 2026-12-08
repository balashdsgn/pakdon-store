"use client";
import { useEffect } from "react";

/** Keep the floating chat above the desktop submit button as the summary becomes sticky. */
export function useChatClearance(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const chat = document.querySelector<HTMLElement>(".chat-action");
    const order = document.querySelector<HTMLElement>(
      ".ck-order-action button",
    );
    if (!chat || !order) return;
    let lift = 0,
      frame = 0;
    function update() {
      frame = 0;
      if (!chat || !order) return;
      const button = order.getBoundingClientRect(),
        floating = chat.getBoundingClientRect();
      const left = floating.left < button.right && floating.right > button.left;
      const top = floating.top + lift,
        bottom = floating.bottom + lift;
      const fontSize = parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      );
      const gap = 0.75 * fontSize;
      lift =
        button.width > 0 &&
        left &&
        top < button.bottom + gap &&
        bottom > button.top - gap
          ? Math.max(0, bottom - button.top + gap)
          : 0;
      chat.style.setProperty("--ck-chat-lift", lift / fontSize + "rem");
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(queue);
    observer.observe(order);
    observer.observe(chat);
    document.addEventListener("scroll", queue, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", queue);
    queue();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", queue, true);
      window.removeEventListener("resize", queue);
      chat.style.removeProperty("--ck-chat-lift");
    };
  }, [active]);
}
