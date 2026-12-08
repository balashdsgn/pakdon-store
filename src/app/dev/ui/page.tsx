import { RouteTransition } from "@/components/layout/RouteTransition";
import { notFound } from "next/navigation";
import { Showcase } from "./showcase";
export default function UiPage() {
  if (process.env.NEXT_PUBLIC_DEMO !== "true") notFound();
  return (
    <RouteTransition>
      <Showcase />
    </RouteTransition>
  );
}
