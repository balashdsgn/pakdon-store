"use client";
import type { ReactNode } from "react";
import { Dialog } from "radix-ui";

export default function DialogRenderer({
  children,
}: {
  children: (primitives: typeof Dialog) => ReactNode;
}) {
  return children(Dialog);
}
