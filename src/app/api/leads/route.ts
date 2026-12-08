import { protectedJson } from "@/lib/security/access";
import { limited } from "@/lib/security/rate-limit";
import { body, checkout } from "@/lib/checkout/server";
import { leadSchema } from "@/lib/schemas/lead";

export const POST = protectedJson(
  limited("leads", async (request) => {
    return body(
      request,
      leadSchema,
      (dto) =>
        dto.website ? Promise.resolve({ ok: true }) : checkout.createLead(dto),
      201,
    );
  }),
);
