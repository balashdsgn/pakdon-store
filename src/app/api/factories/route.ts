import { checkout, safely } from "@/lib/checkout/server";

export async function GET() {
  return safely(() => checkout.getFactories());
}
