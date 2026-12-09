"use client";
import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentProps } from "react";
const Content = dynamic(() => import("./OverlayContent"), { ssr: false });
export function useSmallScreen() {
  const [small, set] = useState(false);
  useEffect(() => {
    const q = matchMedia("(max-width:767px)");
    const sync = () => set(q.matches);
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, []);
  return small;
}
export function Overlay(props: ComponentProps<typeof Content>) {
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (props.open) setOpened(true);
  }, [props.open]);
  return props.open || opened ? <Content {...props} /> : null;
}
