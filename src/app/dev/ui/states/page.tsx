import { RouteTransition } from "@/components/layout/RouteTransition";
import { notFound } from "next/navigation";
import { LoadingView } from "@/components/ui/LoadingView";
import { DemoError } from "./sample";
export default async function StatePage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  if (process.env.NEXT_PUBLIC_DEMO !== "true") notFound();
  const k = (await searchParams).kind;
  if (k === "error") return <DemoError />;
  return (
    <RouteTransition>
      <LoadingView
        kind={
          k === "article" || k === "cart" || k === "product" ? k : "catalog"
        }
      />
    </RouteTransition>
  );
}
