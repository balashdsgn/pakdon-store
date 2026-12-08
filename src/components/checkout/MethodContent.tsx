"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export function MethodContent({
  method,
  children,
}: {
  method: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={method}
        className="ck-method-transition"
        initial={{ gridTemplateRows: "0fr", opacity: 0 }}
        animate={{
          gridTemplateRows: "1fr",
          opacity: 1,
          transition: { duration: reduced ? 0 : 0.24 },
        }}
        exit={{
          gridTemplateRows: "0fr",
          opacity: 0,
          transition: { duration: reduced ? 0 : 0.12 },
        }}
      >
        <div>
          <div className="ck-fields">{children}</div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
