"use client";
import { ErrorView } from "@/components/ui/ErrorView";
export function DemoError() {
  return <ErrorView reset={() => location.reload()} />;
}
