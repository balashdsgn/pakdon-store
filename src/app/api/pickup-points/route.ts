import { z } from 'zod';
import { checkout, invalid, safely } from '@/lib/checkout/server';
import { carrierCodes } from '@/lib/schemas/checkout';

const filters = z.object({
  carrier: z.enum(carrierCodes).optional(),
  city: z.string().trim().max(100).optional(),
});
export async function GET(request: Request) {
  const input = filters.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!input.success) return invalid('Проверьте название службы доставки');
  return safely(() => checkout.getPickupPoints(input.data));
}
