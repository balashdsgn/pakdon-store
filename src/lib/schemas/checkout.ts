import { z } from "zod";

export const carrierCodes = [
  "cdek",
  "avito",
  "ozon",
  "dellin",
  "pek",
  "dpd",
  "baikal",
  "kit",
  "yandex",
] as const;
export type Carrier = (typeof carrierCodes)[number];
export const deliveryCodes = [
  "pickup_point",
  "factory_pickup",
  "courier",
] as const;
export const paymentCodes = ["card", "sbp", "invoice", "cash"] as const;
export type DeliveryMethod = (typeof deliveryCodes)[number];
export type PaymentMethod = (typeof paymentCodes)[number];

export const personalDataVersion = "2026-12-08";
const id = z.string().trim().min(1).max(200);
const short = z.string().trim().max(120);
const comment = z.string().trim().max(1000);
const amount = z.number().finite().min(0).max(1e14);
const quantity = z.number().int().min(1).max(100_000_000);
const dayTime = z.string().datetime({ offset: true });
export const russianPhone = z
  .string()
  .max(28)
  .refine(
    (v) => /^[78]\d{10}$/.test(v.replace(/\D/g, "")) && !/[^\d+()\s-]/.test(v),
    "Укажите телефон",
  );
const fullName = z
  .string()
  .trim()
  .min(2, "Введите ФИО")
  .max(140, "Сократите ФИО до 140 символов");
const email = z.email("Почта в формате name@mail.ru").max(254);
export function validInn(value: string) {
  if (!/^\d{10}(\d{2})?$/.test(value) || /^0+$/.test(value)) return false;
  const digits = [...value].map(Number);
  const control = (weights: number[]) =>
    (weights.reduce(
      (sum, weight, pos) => sum + weight * (digits[pos] ?? 0),
      0,
    ) %
      11) %
    10;
  return digits.length === 10
    ? control([2, 4, 10, 3, 5, 9, 4, 6, 8]) === digits[9]
    : control([7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) === digits[10] &&
        control([3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) === digits[11];
}
export const innSchema = z
  .string()
  .trim()
  .refine(validInn, "Проверьте ИНН и контрольные цифры");
export function allowedPayments(
  delivery: DeliveryMethod,
): readonly PaymentMethod[] {
  return delivery === "pickup_point"
    ? ["card", "sbp", "invoice"]
    : paymentCodes;
}
export const calculatorConfigSchema = z.object({
  width: z.number().min(5).max(150),
  length: z.number().min(5).max(150),
  valve: z.enum(["none", "with", "adhesive"]),
  density: z.union([z.literal(35), z.literal(50), z.literal(75)]),
  quantity: quantity.min(100),
  color: z.enum(["transparent", "white", "metallic"]),
  promoCode: short.optional(),
});
export type CalculatorConfig = z.infer<typeof calculatorConfigSchema>;
export const addressSchema = z.object({
  address: z.string().trim().min(5, "Введите улицу и номер дома").max(350),
  apartment: short.optional(),
  driverComment: comment.optional(),
});
export type AddressDto = z.infer<typeof addressSchema>;
const companySchema = z
  .object({
    inn: innSchema,
    kpp: z
      .string()
      .regex(/^\d{9}$/, "В КПП должно быть 9 цифр")
      .optional(),
    name: short.min(2, "Введите название организации или ИП"),
    legalAddress: z.string().trim().max(350).optional(),
  })
  .superRefine((company, ctx) => {
    if (company.inn.length === 12 && company.kpp)
      ctx.addIssue({ code: "custom", path: ["kpp"], message: "У ИП нет КПП" });
  });
export const orderItemSchema = z.object({
  productId: id,
  variantId: id,
  externalId1C: z.uuid().nullable(),
  variantExternalId1C: z.uuid().nullable(),
  article: id,
  packs: quantity,
  unitsQty: quantity,
  pricePerUnit: amount.positive(),
  custom: calculatorConfigSchema.optional(),
});
export const orderSchema = z
  .object({
    idempotencyKey: z.uuid(),
    items: z
      .array(orderItemSchema)
      .min(1, "В корзине пока пусто")
      .max(200, "В одном заказе до 200 позиций"),
    delivery: z.discriminatedUnion("method", [
      z.object({
        method: z.literal("pickup_point"),
        carrier: z.enum(carrierCodes),
        pointId: id,
        address: addressSchema.shape.address,
      }),
      z.object({ method: z.literal("factory_pickup"), factoryId: id }),
      z.object({ method: z.literal("courier"), address: addressSchema }),
    ]),
    customer: z.object({ fullName, phone: russianPhone, email }),
    payment: z.discriminatedUnion("method", [
      z.object({ method: z.literal("card"), payOnPickup: z.boolean() }),
      z.object({ method: z.literal("sbp") }),
      z.object({ method: z.literal("invoice"), company: companySchema }),
      z.object({ method: z.literal("cash") }),
    ]),
    promoCode: z.string().trim().min(1).max(30).optional(),
    comment: comment.optional(),
    consents: z.object({
      personalData: z.literal(true),
      personalDataVersion: z.literal(personalDataVersion),
      acceptedAt: dayTime,
    }),
    clientTotals: z.object({
      subtotal: amount,
      discount: amount,
      delivery: amount.nullable(),
      total: amount,
    }),
  })
  .superRefine((dto, ctx) => {
    if (
      !allowedPayments(dto.delivery.method).includes(dto.payment.method) ||
      (dto.delivery.method === "pickup_point" &&
        dto.payment.method === "card" &&
        dto.payment.payOnPickup)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["payment"],
        message: "Этот способ оплаты недоступен для выбранной доставки",
      });
    }
    const variants = new Set<string>();
    dto.items.forEach((item, index) => {
      const key = item.productId + "/" + item.variantId;
      if (variants.has(key))
        ctx.addIssue({
          code: "custom",
          path: ["items", index],
          message: "Позиция указана дважды",
        });
      variants.add(key);
      if (item.unitsQty % item.packs !== 0)
        ctx.addIssue({
          code: "custom",
          path: ["items", index, "unitsQty"],
          message: "Число единиц должно быть кратно упаковке",
        });
    });
  });
export type CreateOrderDto = z.infer<typeof orderSchema>;
export interface CreateOrderResult {
  orderId: string;
  orderNumber: string;
  status: "created" | "awaiting_payment" | "awaiting_invoice";
  paymentUrl?: string;
}
export const checkoutFormSchema = z
  .object({
    deliveryMethod: z.enum(deliveryCodes),
    paymentMethod: z.enum(paymentCodes),
    carrier: z.enum(["all", ...carrierCodes]),
    pointId: z.string(),
    factoryId: z.string(),
    address: z.string().max(350),
    apartment: short,
    driverComment: comment,
    fullName,
    phone: russianPhone,
    email,
    inn: z.string().max(12),
    kpp: z.string().max(9),
    companyName: short,
    legalAddress: z.string().trim().max(350),
    companyLookupInn: z.string().max(12),
    payOnPickup: z.boolean(),
    consent: z.boolean(),
  })
  .superRefine((values, ctx) => {
    const fail = (field: keyof typeof values, message: string) =>
      ctx.addIssue({ code: "custom", path: [field], message });
    if (values.deliveryMethod === "pickup_point" && !values.pointId)
      fail("pointId", "Выберите пункт выдачи");
    if (values.deliveryMethod === "factory_pickup" && !values.factoryId)
      fail("factoryId", "Выберите адрес завода");
    if (values.deliveryMethod === "courier" && values.address.trim().length < 5)
      fail("address", "Введите улицу и номер дома");
    if (!allowedPayments(values.deliveryMethod).includes(values.paymentMethod))
      fail("paymentMethod", "Выберите способ оплаты");
    if (values.paymentMethod === "invoice") {
      if (!validInn(values.inn))
        fail(
          "inn",
          [10, 12].includes(values.inn.length)
            ? "Проверьте ИНН — не сходится контрольное число"
            : "Укажите ИНН, 10 или 12 цифр",
        );
      if (values.companyName.trim().length < 2)
        fail("companyName", "Введите название организации или ИП");
      if (values.inn.length === 10 && values.kpp && !/^\d{9}$/.test(values.kpp))
        fail("kpp", "В КПП должно быть 9 цифр");
    }
    if (!values.consent) fail("consent", "Нужно согласие на обработку данных");
  });
export type CheckoutValues = z.infer<typeof checkoutFormSchema>;
export const defaults: CheckoutValues = {
  deliveryMethod: "factory_pickup",
  paymentMethod: "card",
  carrier: "all",
  factoryId: "rostov",
  pointId: "",
  address: "",
  apartment: "",
  driverComment: "",
  fullName: "",
  phone: "",
  email: "",
  inn: "",
  kpp: "",
  companyName: "",
  legalAddress: "",
  companyLookupInn: "",
  payOnPickup: false,
  consent: false,
};
