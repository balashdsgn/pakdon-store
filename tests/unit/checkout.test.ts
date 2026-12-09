import { describe, expect, it } from "vitest";
import {
  allowedPayments,
  checkoutFormSchema,
  defaults,
  orderSchema,
  personalDataVersion,
  validInn,
  type CreateOrderDto,
} from "../../src/lib/schemas/checkout";
import { leadSchema } from "../../src/lib/schemas/lead";
import {
  cartTotals,
  linePrices,
  promoResult,
  localCourierCity,
} from "../../src/lib/checkout/pricing";
import { customProductName } from "../../src/lib/checkout/item-name";
import { bagPrice, defaultConfig } from "../../src/lib/pricing/calculator";
import { DemoOrders, OrderConflict } from "../../src/lib/checkout/order-memory";

const base: CreateOrderDto = {
  idempotencyKey: "b4df9b96-9b25-4440-8dcd-3858f7e15e93",
  items: [
    {
      productId: "pack",
      variantId: "pack-15",
      externalId1C: null,
      variantExternalId1C: null,
      article: "PAD-VPP-15x20",
      packs: 2,
      unitsQty: 2000,
      pricePerUnit: 4.99,
    },
  ],
  customer: {
    fullName: "Демо покупатель",
    phone: "+7 (999) 555-22-11",
    email: "demo@example.org",
  },
  delivery: { method: "factory_pickup", factoryId: "rostov" },
  payment: { method: "card", payOnPickup: true },
  consents: {
    personalData: true,
    acceptedAt: "2026-12-08T10:00:00.000Z",
    personalDataVersion,
  },
  clientTotals: { subtotal: 9980, discount: 0, delivery: 0, total: 9980 },
};
describe("Оформление", () => {
  it("проверяет обе контрольные суммы ИНН и запрещает пустой ИНН", () => {
    expect(validInn("6122017154")).toBe(true);
    expect(validInn("500100732259")).toBe(true);
    for (const bad of [
      "6122017155",
      "500100732258",
      "500100732249",
      "0000000000",
      "",
      "000012",
    ])
      expect(validInn(bad)).toBe(false);
  });
  it("счёт требует ИНН и названия, у ИП нельзя передать КПП", () => {
    const invoice = {
      method: "invoice",
      company: { inn: "500100732259", name: "ИП Иванов" },
    };
    expect(orderSchema.safeParse({ ...base, payment: invoice }).success).toBe(
      true,
    );
    expect(
      orderSchema.safeParse({
        ...base,
        payment: {
          ...invoice,
          company: { ...invoice.company, kpp: "123456789" },
        },
      }).success,
    ).toBe(false);
    const values = { ...defaults, ...base.customer, consent: true };
    expect(checkoutFormSchema.safeParse(values).success).toBe(true);
    expect(
      checkoutFormSchema.safeParse({ ...values, paymentMethod: "invoice" })
        .success,
    ).toBe(false);
    expect(
      checkoutFormSchema.safeParse({
        ...values,
        paymentMethod: "invoice",
        inn: "6122017154",
        companyName: "ООО Тест",
      }).success,
    ).toBe(true);
  });
  it("при ПВЗ доступны карта онлайн, СБП и счёт", () => {
    const delivery = {
      method: "pickup_point",
      carrier: "cdek",
      pointId: "test",
      address: "Ростов, Ленина, 43",
    };
    expect(allowedPayments("pickup_point")).toEqual(["card", "sbp", "invoice"]);
    for (const payment of [
      { method: "cash" },
      { method: "card", payOnPickup: true },
    ])
      expect(
        orderSchema.safeParse({ ...base, delivery, payment }).success,
      ).toBe(false);
    expect(
      orderSchema.safeParse({
        ...base,
        delivery,
        payment: { method: "card", payOnPickup: false },
      }).success,
    ).toBe(true);
  });
  it("проверяет согласие, контакты, количество и адрес формы", () => {
    const values = { ...defaults, ...base.customer, consent: true };
    expect(
      checkoutFormSchema.safeParse({ ...values, consent: false }).success,
    ).toBe(false);
    expect(
      checkoutFormSchema.safeParse({
        ...values,
        deliveryMethod: "courier",
        address: "",
      }).success,
    ).toBe(false);
    expect(
      checkoutFormSchema.safeParse({
        ...values,
        deliveryMethod: "pickup_point",
        pointId: "",
      }).success,
    ).toBe(false);
    expect(orderSchema.safeParse({ ...base, items: [] }).success).toBe(false);
    expect(
      orderSchema.safeParse({
        ...base,
        items: [{ ...base.items[0], unitsQty: 3 }],
      }).success,
    ).toBe(false);
    expect(
      orderSchema.safeParse({
        ...base,
        consents: { ...base.consents, personalData: false },
      }).success,
    ).toBe(false);
    expect(
      orderSchema.safeParse({
        ...base,
        customer: { ...base.customer, phone: "999" },
      }).success,
    ).toBe(false);
  });
  it("даёт повторной отправке тот же заказ, а изменённому телу возвращает конфликт", () => {
    const orders = new DemoOrders(),
      lines = [{ name: "Пакет", units: 2000, amount: 9980 }];
    const now = Date.UTC(2026, 11, 8);
    const first = orders.commit(base, lines, now);
    expect(orders.commit(base, lines, now + 1000)).toEqual(first);
    expect(() =>
      orders.commit({ ...base, comment: "изменение" }, lines, now + 2000),
    ).toThrow(OrderConflict);
    expect(orders.find(first.orderId, now + 3000)?.number).toMatch(
      /^ПАД-2026-\d{6}$/,
    );
    expect(orders.find(first.orderId, now + 3000)).not.toHaveProperty(
      "customer",
    );
    expect(orders.find("unknown")).toBeNull();
  });
  it("определяет состояние новых заказов для карты, СБП, счёта и наличных", () => {
    const payments: CreateOrderDto["payment"][] = [
      { method: "card", payOnPickup: false },
      { method: "sbp" },
      { method: "invoice", company: { inn: "6122017154", name: "ООО Тест" } },
      { method: "cash" },
    ];
    expect(
      payments.map(
        (payment) => new DemoOrders().commit({ ...base, payment }, []).status,
      ),
    ).toEqual([
      "awaiting_payment",
      "awaiting_payment",
      "awaiting_invoice",
      "created",
    ]);
  });
  it("проверяет телефон и согласие в общей форме заявки", () => {
    const lead = {
      name: "Анна",
      phone: "8 (999) 555-22-11",
      channel: "Звонок",
      consent: true,
    };
    expect(leadSchema.safeParse(lead).success).toBe(true);
    expect(leadSchema.safeParse({ ...lead, phone: "123" }).success).toBe(false);
    expect(leadSchema.safeParse({ ...lead, consent: false }).success).toBe(
      false,
    );
  });
});
describe("Итоги корзины", () => {
  const item = { pricePerUnit: 4.99, packQty: 1000, packs: 2 };
  it("умножает фасовку один раз", () =>
    expect(linePrices(item).total).toBe(9980));
  it("берёт максимальную скидку достигнутого порога с округлением за единицу", () => {
    expect(
      linePrices({
        ...item,
        packs: 5,
        priceTiers: [
          { minPacks: 5, discountPercent: 3 },
          { minPacks: 10, discountPercent: 8 },
        ],
      }),
    ).toMatchObject({ unitPrice: 4.84, total: 24_200 });
  });
  it("дает одинаковую сумму в карточке, строках и проверке BFF", () => {
    expect(
      cartTotals([item], "factory_pickup", promoResult(" pak10 ")),
    ).toEqual({ subtotal: 9980, discount: 998, delivery: 0, total: 8982 });
    expect(cartTotals([item], "pickup_point", null).delivery).toBeNull();
    expect(
      cartTotals([item], "pickup_point", null, { freePoint: true }).delivery,
    ).toBe(0);
    expect(
      cartTotals([item], "courier", promoResult("FREESHIP")).delivery,
    ).toBe(0);
    expect(
      cartTotals([{ ...item, packs: 3 }], "courier", null, {
        address: "Краснодар, ул. Красная, 100",
      }).delivery,
    ).toBe(0);
    expect(promoResult("START5").discountPercent).toBe(5);
    expect(promoResult(" pak2 ")).toMatchObject({
      valid: true,
      discountPercent: 2,
    });
    const pack = {
      ...defaultConfig,
      width: 100,
      length: 100,
      valve: "none" as const,
      quantity: 5000,
    };
    expect(bagPrice(pack)).toBe(84);
    expect(bagPrice({ ...pack, promoCode: " pak2 " })).toBe(82.32);
    expect(promoResult("expired").valid).toBe(false);
    expect(promoResult("constructor").valid).toBe(false);
  });
});

describe("Город доставки и промокоды индивидуального пакета", () => {
  const base = { pricePerUnit: 100, packQty: 100, packs: 1 };
  it("ограничивает бесплатную доставку при заказе от 10 000 ₽ двумя городами", () => {
    for (const address of [
      "г. Ростов-на-Дону, ул. Ленина, 43",
      "Россия, Краснодарский край, 350000 г Краснодар, ул. Красная, 11",
      "ростов – на – дону ул. Садовая, 31",
    ]) {
      expect(localCourierCity(address)).toBe(true);
      expect(cartTotals([base], "courier", null, { address }).delivery).toBe(0);
    }
    for (const address of [
      "",
      "Москва, ул. Краснодарская, 12",
      "ул. Краснодарская, 5",
      "Краснодарский край, г. Сочи, ул. Краснодарская, 1",
      "пос. Краснодарский, 10",
      "Москва, улица Ростов-на-Дону, 1",
    ]) {
      expect(localCourierCity(address)).toBe(false);
      expect(
        cartTotals([base], "courier", null, { address }).delivery,
      ).toBeNull();
    }
    expect(
      cartTotals([base], "courier", promoResult("PAK10"), {
        address: "Краснодар, ул. Красная, 1",
      }).delivery,
    ).toBeNull();
  });
  it("применяет процент только к строкам, в чью цену он ещё не входит", () => {
    for (const code of ["PAK10", "START5", "PAK2"]) {
      const packed = { ...base, pricePerUnit: 90, custom: { promoCode: code } };
      expect(
        cartTotals([packed], "factory_pickup", promoResult("PAK10")),
      ).toMatchObject({ subtotal: 9000, discount: 0, total: 9000 });
      expect(
        cartTotals([packed, base], "factory_pickup", promoResult("PAK10")),
      ).toMatchObject({ subtotal: 19000, discount: 1000, total: 18000 });
    }
  });
  it("переносит бесплатную доставку из калькулятора, сохраняя скидку на товары", () => {
    const custom = {
      ...base,
      pricePerUnit: 10,
      custom: { promoCode: " freeship " },
    };
    expect(
      cartTotals([base, custom], "courier", promoResult("START5"), {
        address: "Москва, ул. Красная, 5",
      }),
    ).toEqual({ subtotal: 11000, discount: 550, total: 10450, delivery: 0 });
  });
  it("различает варианты одного размера по цвету, клапану и плотности", () => {
    const first = customProductName({
      ...defaultConfig,
      color: "white",
      valve: "none",
      density: 35,
    });
    expect(first).toContain("белый, без клапана, 35");
    expect(
      customProductName({
        ...defaultConfig,
        color: "metallic",
        valve: "adhesive",
        density: 75,
      }),
    ).toContain("металлизированный, с клапаном и клеевым слоем, 75");
  });
});
