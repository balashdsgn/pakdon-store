"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { Factory } from "@/lib/api/types";
import { Button } from "@/components/ui/Button";

const AddressMap = dynamic(() => import("@/components/checkout/AddressMap"), {
  ssr: false,
  loading: () => <p role="status">Загружаем карту…</p>,
});
export function FactoryMap({ factories }: { factories: Factory[] }) {
  const [visible, show] = useState(false);
  const [selected, select] = useState(factories[0]?.id);
  if (!visible)
    return (
      <Button tone="secondary" onClick={() => show(true)}>
        Показать заводы на карте
      </Button>
    );
  return (
    <AddressMap
      factory
      selected={selected}
      locations={factories.map((f) => ({
        id: f.id,
        label: f.city,
        address: f.address,
        coords: f.coords,
        badge: "factory",
        route: f.yandexUrl,
      }))}
      onPick={(id) => {
        select(id);
        document
          .getElementById("factory-" + id)
          ?.focus({ preventScroll: false });
      }}
    />
  );
}
