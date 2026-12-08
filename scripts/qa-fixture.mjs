import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
export async function makeFixture(index = 0) {
  const [p] = JSON.parse(await readFile("src/data/mock/products.json", "utf8")),
    v = p.variants[index];
  return {
    id: v.id,
    productId: p.id,
    variantId: v.id,
    article: v.article,
    name: v.name,
    image: v.images[0].src,
    pricePerUnit: v.pricePerUnit,
    packQty: v.packQty,
    packs: 1,
    unit: p.unit,
    externalId1C: null,
    variantExternalId1C: null,
    priceTiers: p.priceTiers,
  };
}
export async function seed(page, line) {
  await page.evaluate(
    (l) =>
      localStorage.setItem(
        "pad-shop-cart-v1",
        JSON.stringify({
          state: { lines: Array.isArray(l) ? l : [l] },
          version: 0,
        }),
      ),
    line,
  );
}
export async function demoOrder(base, line) {
  const total = (Math.round(line.pricePerUnit * 100) * line.packQty) / 100;
  const dto = {
    idempotencyKey: randomUUID(),
    items: [
      {
        productId: line.productId,
        variantId: line.variantId,
        article: line.article,
        externalId1C: null,
        variantExternalId1C: null,
        packs: 1,
        unitsQty: line.packQty,
        pricePerUnit: line.pricePerUnit,
      },
    ],
    customer: {
      fullName: "Покупатель Демо",
      phone: "+7 (999) 000-00-00",
      email: "demo@example.org",
    },
    delivery: { method: "factory_pickup", factoryId: "rostov" },
    payment: { method: "cash" },
    consents: {
      personalData: true,
      acceptedAt: new Date().toISOString(),
      personalDataVersion: "2026-12-08",
    },
    clientTotals: { subtotal: total, discount: 0, delivery: 0, total },
  };
  const res = await fetch(base + "/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  if (!res.ok) throw Error("Демонстрационный заказ: " + (await res.text()));
  return (await res.json()).orderId;
}
