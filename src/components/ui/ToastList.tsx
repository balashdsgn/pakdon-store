"use client";
import { AnimatePresence, LazyMotion, domAnimation } from "motion/react";
import { Toast, type ToastItem } from "./Toast";
export default function ToastList({
  notices,
  dismiss,
}: {
  notices: ToastItem[];
  dismiss: (id: number) => void;
}) {
  return (
    <LazyMotion features={domAnimation}>
      <AnimatePresence>
        {notices.map((item) => (
          <Toast key={item.id} item={item} dismiss={dismiss} />
        ))}
      </AnimatePresence>
    </LazyMotion>
  );
}
