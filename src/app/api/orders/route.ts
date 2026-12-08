import { z } from 'zod';
import { body, checkout, invalid, safely } from '@/lib/checkout/server';
import { orderSchema } from '@/lib/schemas/checkout';

export async function POST(request: Request) {
  return body(request, orderSchema, (dto) => checkout.createOrder(dto), 201);
}
export async function GET(request: Request) {
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get('id'));
  if (!id.success) return invalid('Некорректный номер заказа');
  return safely(() => checkout.getReceipt(id.data));
}
