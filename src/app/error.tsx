"use client";
import { ErrorView } from "@/components/ui/ErrorView";
import { useEffect, useState } from "react";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const [phone, setPhone] = useState("");
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/factories", { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data) => setPhone((data.factories ?? data)[0]?.phone ?? ""))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);
  return <ErrorView reset={reset} phone={phone} />;
}
