"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, type ComponentProps } from "react";

type Connection = EventTarget & {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
};
function connection() {
  return (navigator as Navigator & { connection?: Connection }).connection;
}
export function canPrefetchOnIntent() {
  return !connection()?.saveData;
}
function canPrefetch() {
  const network = connection();
  return (
    !network?.saveData &&
    !["slow-2g", "2g", "3g"].includes(network?.effectiveType ?? "") &&
    // NetworkInformation rounds and varies the reported downlink between visits.
    !(network?.downlink && network.downlink <= 2)
  );
}
function subscribe(notify: () => void) {
  const network = connection();
  network?.addEventListener("change", notify);
  return () => network?.removeEventListener("change", notify);
}
const onServer = () => false;
export default function StoreLink({
  intent,
  prefetch,
  onPointerEnter,
  onFocus,
  onTouchStart,
  ...props
}: ComponentProps<typeof Link> & { intent?: boolean }) {
  const automatic = useSyncExternalStore(subscribe, canPrefetch, onServer);
  const router = useRouter();
  function warm() {
    if (intent && typeof props.href === "string" && canPrefetchOnIntent())
      router.prefetch(props.href);
  }
  return (
    <Link
      {...props}
      prefetch={intent || !automatic ? false : prefetch}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") warm();
        onPointerEnter?.(e);
      }}
      onTouchStart={(e) => {
        warm();
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        warm();
        onFocus?.(e);
      }}
    />
  );
}
