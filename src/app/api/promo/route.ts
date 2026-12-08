import { protectedJson } from "@/lib/security/access";
import { limited } from "@/lib/security/rate-limit";
import { z } from "zod";
import { body, checkout } from "@/lib/checkout/server";

const promoSchema = z.object({
  code: z.string().trim().min(1).max(30),
  cart: z.object({ subtotal: z.number().min(0).finite() }).optional(),
});
export const POST = protectedJson(
  limited("promo", async (request) => {
    return body(request, promoSchema, (input) =>
      checkout.validatePromo(input.code, input.cart?.subtotal),
    );
  }),
);
