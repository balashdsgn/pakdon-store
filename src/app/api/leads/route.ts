import { body, checkout } from "@/lib/checkout/server";
import { leadSchema } from "@/lib/schemas/lead";

export async function POST(request: Request) {
  return body(
    request,
    leadSchema,
    (dto) =>
      dto.website ? Promise.resolve({ ok: true }) : checkout.createLead(dto),
    201,
  );
}
