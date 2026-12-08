import { checkout, invalid, safely } from "@/lib/checkout/server";
import { innSchema } from "@/lib/schemas/checkout";

export async function GET(request: Request) {
  const input = innSchema.safeParse(
    new URL(request.url).searchParams.get("inn"),
  );
  if (!input.success) return invalid("Проверьте ИНН и контрольные цифры");
  return safely(() => checkout.findCompanyByInn(input.data));
}
