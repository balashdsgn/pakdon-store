import "server-only";

import { z } from "zod";
import { catalog } from "@/lib/api/catalog";
import { bagPrice } from "@/lib/pricing/calculator";
import { customProductName } from "./item-name";
import type { Factory, PickupPoint } from "@/lib/api/types";
import pointData from "@/data/mock/pickup-points.json";
import type { LeadDto } from "../schemas/lead";
import type {
  CreateOrderDto,
  CreateOrderResult,
  Carrier,
} from "../schemas/checkout";
import { DemoOrders, OrderConflict, type OrderReceipt } from "./order-memory";
import {
  cartTotals,
  linePrices,
  promoResult,
  type PromoResult,
} from "./pricing";

type Company = {
  inn: string;
  name: string;
  kpp?: string;
  legalAddress?: string;
};
type Query = { city?: string; carrier?: Carrier };
interface CheckoutRepository {
  getFactories(): Promise<Factory[]>;
  getPickupPoints(params: Query): Promise<PickupPoint[]>;
  validatePromo(code: string, subtotal?: number): Promise<PromoResult>;
  findCompanyByInn(inn: string): Promise<Company | null>;
  createLead(dto: LeadDto): Promise<{ ok: true }>;
  createOrder(dto: CreateOrderDto): Promise<CreateOrderResult>;
  getReceipt(id: string): Promise<OrderReceipt | null>;
}
const shelf = globalThis as typeof globalThis & {
  __padDemoOrders?: DemoOrders;
};
const orders =
  shelf.__padDemoOrders && typeof shelf.__padDemoOrders.previous === "function"
    ? shelf.__padDemoOrders
    : (shelf.__padDemoOrders = new DemoOrders());
const fixtures = [
  { inn: "6122017154", name: "ООО «ПолиАэрПак-Дон»", kpp: "612201001" },
  { inn: "7707083893", name: "ПАО Сбербанк", kpp: "773601001" },
  { inn: "500100732259", name: "ИП Иванов И. И." },
];
const delay = async () => {
  if (process.env.MOCK_LATENCY === "true")
    await new Promise((resolve) =>
      setTimeout(resolve, 300 + Math.random() * 300),
    );
};
const mock: CheckoutRepository = {
  async getFactories() {
    await delay();
    return (await catalog.getContacts()).factories;
  },
  async getPickupPoints({ carrier, city }) {
    await delay();
    return (pointData as unknown as PickupPoint[]).filter(
      (p) =>
        (!carrier || p.carrier === carrier) &&
        (!city || p.city.toLowerCase().includes(city.toLowerCase())),
    );
  },
  async validatePromo(code) {
    await delay();
    return promoResult(code);
  },
  async findCompanyByInn(inn) {
    await delay();
    return fixtures.find((c) => c.inn === inn) ?? null;
  },
  async createLead() {
    await delay();
    return { ok: true };
  },
  async createOrder(dto) {
    await delay();
    const existing = orders.previous(dto);
    if (existing) return existing;
    const [products, contacts] = await Promise.all([
      catalog.getAllProducts(),
      catalog.getContacts(),
    ]);
    const destination = dto.delivery;
    let freePoint = false;
    if (
      destination.method === "factory_pickup" &&
      !contacts.factories.some((f) => f.id === destination.factoryId)
    )
      throw new OrderConflict("Выберите один из доступных заводов");
    if (destination.method === "pickup_point") {
      const point = (pointData as unknown as PickupPoint[]).find(
        (p) =>
          p.id === destination.pointId &&
          p.carrier === destination.carrier &&
          p.address === destination.address,
      );
      if (!point)
        throw new OrderConflict(
          "Пункт выдачи изменился. Выберите его ещё раз.",
        );
      freePoint = point.freeDelivery;
    }
    const checked = dto.items.map((item) => {
      if (item.custom) {
        if (
          item.unitsQty !== item.packs ||
          item.custom.quantity !== item.packs ||
          Math.abs(bagPrice(item.custom) - item.pricePerUnit) > 0.001
        )
          throw new OrderConflict("Проверьте количество заказных пакетов");
        return {
          name: customProductName(item.custom),
          custom: item.custom,
          unitPrice: item.pricePerUnit,
          packQty: 1,
          packs: item.packs,
        };
      }
      const product = products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (
        !product ||
        !variant ||
        !variant.available ||
        variant.article !== item.article ||
        item.unitsQty !== variant.packQty * item.packs
      ) {
        throw new OrderConflict(
          "Параметры позиции изменились. Откройте её в каталоге и обновите корзину.",
        );
      }
      const price = linePrices({
        pricePerUnit: variant.pricePerUnit,
        packQty: variant.packQty,
        packs: item.packs,
        priceTiers: product.priceTiers,
      });
      if (Math.abs(price.unitPrice - item.pricePerUnit) > 0.001)
        throw new OrderConflict("Цена изменилась. Обновите позицию в корзине.");
      return {
        name: variant.name,
        unitPrice: price.unitPrice,
        packQty: variant.packQty,
        packs: item.packs,
      };
    });
    const offer = dto.promoCode ? promoResult(dto.promoCode) : null;
    if (offer && !offer.valid) throw new OrderConflict(offer.message);
    const calculated = cartTotals(
      checked.map((v) => ({ ...v, pricePerUnit: v.unitPrice })),
      destination.method,
      offer,
      {
        freePoint,
        address:
          destination.method === "courier"
            ? destination.address.address
            : undefined,
      },
    );
    if (
      (Object.keys(calculated) as (keyof typeof calculated)[]).some(
        (k) => calculated[k] !== dto.clientTotals[k],
      )
    )
      throw new OrderConflict(
        "Итог заказа изменился. Проверьте сумму в корзине.",
      );
    return orders.commit(
      dto,
      checked.map((v) => ({
        name: v.name,
        units: v.packQty * v.packs,
        amount: (Math.round(v.unitPrice * 100) * v.packQty * v.packs) / 100,
      })),
    );
  },
  async getReceipt(id) {
    return orders.find(id);
  },
};
export class GatewayError extends Error {}
async function request<T>(path: string, body?: unknown): Promise<T> {
  const base = process.env.API_BASE_URL;
  if (!base) throw new GatewayError("Не настроен адрес сервера");
  const res = await fetch(base.replace(/\/$/, "") + path, {
    method: body === undefined ? "GET" : "POST",
    headers:
      body !== undefined ? { "content-type": "application/json" } : undefined,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    if (res.status === 409)
      throw new OrderConflict("Параметры заказа изменились");
    throw new GatewayError("Сервис временно недоступен");
  }
  return (await res.json()) as T;
}
const http: CheckoutRepository = {
  getFactories: () => request("/factories"),
  getPickupPoints: (q) =>
    request(
      "/pickup-points?" +
        new URLSearchParams(
          Object.entries(q).filter(
            (entry): entry is [string, string] => typeof entry[1] === "string",
          ),
        ),
    ),
  validatePromo: (code, subtotal) =>
    request("/promo", { code, cart: { subtotal } }),
  findCompanyByInn: (inn) =>
    request("/company-by-inn?inn=" + encodeURIComponent(inn)),
  createLead: (dto) => request("/leads", dto),
  createOrder: (dto) => request("/orders", dto),
  getReceipt: (id) => request("/orders/" + encodeURIComponent(id) + "/receipt"),
};
export const checkout = process.env.DATA_SOURCE === "http" ? http : mock;
export interface RateLimiter {
  allow(key: string, action: "order" | "lead"): Promise<boolean>;
}
// The production BFF supplies a shared rate limiter before order/lead writes.
export async function safely(action: () => Promise<unknown>, status = 200) {
  try {
    return Response.json(await action(), {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const conflict = error instanceof OrderConflict;
    return Response.json(
      {
        error: conflict
          ? error.message
          : "Сервис временно недоступен. Попробуйте ещё раз.",
      },
      { status: conflict ? 409 : 503 },
    );
  }
}
export async function body<T>(
  req: Request,
  schema: z.ZodType<T>,
  action: (value: T) => Promise<unknown>,
  status?: number,
) {
  let input: unknown;
  try {
    input = await req.json();
  } catch {
    return Response.json({ error: "Некорректный JSON" }, { status: 400 });
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return Response.json(
      {
        error: "Проверьте поля формы",
        issues: parsed.error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 422 },
    );
  return safely(() => action(parsed.data), status);
}
export function invalid(message: string) {
  return Response.json({ error: message }, { status: 422 });
}
