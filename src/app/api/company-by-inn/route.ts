import { limited } from "@/lib/security/rate-limit";
import { checkout, invalid, safely } from "@/lib/checkout/server";
import { innSchema } from "@/lib/schemas/checkout";

export const GET = limited("company", async (request) => {
  const input = innSchema.safeParse(
    new URL(request.url).searchParams.get("inn"),
  );
  if (!input.success) return invalid("Проверьте ИНН и контрольные цифры");
  return safely(() => checkout.findCompanyByInn(input.data));
});
