import { protectedJson } from "@/lib/security/access";
import { limited } from "@/lib/security/rate-limit";
import { z } from "zod";
import { body, checkout, invalid, safely } from "@/lib/checkout/server";
import { orderSchema } from "@/lib/schemas/checkout";

export const POST = protectedJson(
  limited("orders", async (request) => {
    return body(request, orderSchema, (dto) => checkout.createOrder(dto), 201);
  }),
);
export const GET = protectedJson(
  limited("orders", async (request) => {
    const id = z.uuid().safeParse(new URL(request.url).searchParams.get("id"));
    if (!id.success) return invalid("Некорректный номер заказа");
    return safely(() => checkout.getReceipt(id.data));
  }),
);
