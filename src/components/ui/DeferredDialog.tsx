"use client";
import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentProps } from "react";

export const loadDialog = () => import("./DialogRenderer");
const Renderer = dynamic(loadDialog, { ssr: false });

export function DeferredDialog({
  open,
  children,
}: ComponentProps<typeof Renderer> & { open: boolean }) {
  const [used, setUsed] = useState(false);
  useEffect(() => {
    if (open) setUsed(true);
  }, [open]);
  return open || used ? <Renderer>{children}</Renderer> : null;
}
