import { DemoOrderNotice } from "@/components/checkout/DemoOrderNotice";
import { RouteTransition } from "@/components/layout/RouteTransition";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { notFound } from "next/navigation";
import { z } from "zod";
import Success from "@/components/checkout/Success";
import { catalog } from "@/lib/api/catalog";
import { checkout } from "@/lib/checkout/server";
import "@/styles/checkout.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Подтверждение заказа",
  description: "Номер и состав оформленного заказа.",
  robots: { index: false, follow: false },
};
export default async function SuccessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [receipt, contacts] = await Promise.all([
    checkout.getReceipt(id),
    catalog.getContacts(),
  ]);
  return (
    <RouteTransition>
      <>
        <Breadcrumbs
          items={[
            { label: "Корзина", href: "/cart" },
            { label: "Подтверждение" },
          ]}
        />
        <DemoOrderNotice />
        <Success
          receipt={receipt}
          id={id}
          phone={contacts.factories[0]?.phone ?? ""}
          email={contacts.company.email}
        />
      </>
    </RouteTransition>
  );
}
