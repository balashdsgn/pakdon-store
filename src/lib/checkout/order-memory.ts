import { createHash, randomUUID } from "node:crypto";
import type { CreateOrderDto, CreateOrderResult } from "../schemas/checkout";

export interface OrderReceipt {
  id: string;
  number: string;
  payment: CreateOrderDto["payment"]["method"];
  total: number;
  lines: { name: string; units: number; amount: number }[];
}
interface StoredOrder {
  result: CreateOrderResult;
  receipt: OrderReceipt;
  fingerprint: string;
  inserted: number;
}
export class OrderConflict extends Error {}
export class DemoOrders {
  private readonly attempts = new Map<string, StoredOrder>();
  private readonly receipts = new Map<string, OrderReceipt>();
  private sequence = 0;
  private purge(now: number, capacity = 1001) {
    for (const [key, record] of this.attempts) {
      if (
        now - record.inserted < 24 * 60 * 60 * 1000 &&
        this.attempts.size < capacity
      )
        break;
      this.attempts.delete(key);
      this.receipts.delete(record.receipt.id);
    }
  }
  private fingerprint(dto: CreateOrderDto) {
    return createHash("sha256").update(JSON.stringify(dto)).digest("hex");
  }
  find(id: string, now = Date.now()) {
    this.purge(now);
    return this.receipts.get(id) ?? null;
  }
  previous(dto: CreateOrderDto, now = Date.now()) {
    this.purge(now);
    const record = this.attempts.get(dto.idempotencyKey);
    if (!record) return null;
    if (record.fingerprint !== this.fingerprint(dto))
      throw new OrderConflict("Состав заказа изменился. Обновите оформление.");
    return record.result;
  }
  commit(
    dto: CreateOrderDto,
    lines: OrderReceipt["lines"],
    now = Date.now(),
  ): CreateOrderResult {
    const existing = this.previous(dto, now);
    if (existing) return existing;
    this.purge(now, 1000);
    const fingerprint = this.fingerprint(dto);
    const orderId = randomUUID();
    this.sequence += 1;
    const orderNumber = `ПАД-${new Date(now).getUTCFullYear()}-${String(this.sequence).padStart(6, "0")}`;
    const status =
      dto.payment.method === "invoice"
        ? "awaiting_invoice"
        : dto.payment.method === "sbp" ||
            (dto.payment.method === "card" && !dto.payment.payOnPickup)
          ? "awaiting_payment"
          : "created";
    const result: CreateOrderResult = { orderId, orderNumber, status };
    const receipt: OrderReceipt = {
      id: orderId,
      number: orderNumber,
      payment: dto.payment.method,
      total: dto.clientTotals.total,
      lines,
    };
    this.attempts.set(dto.idempotencyKey, {
      result,
      receipt,
      fingerprint,
      inserted: now,
    });
    this.receipts.set(orderId, receipt);
    return result;
  }
}
