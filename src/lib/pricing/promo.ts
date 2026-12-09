import banners from "@/data/mock/banners.json";

export const promoDiscounts: Record<string, number> = {
  PAK10: 10,
  START5: 5,
  FREESHIP: 0,
  ...Object.fromEntries(
    banners
      .filter((b) => b.promoCode)
      .map((b) => [b.promoCode, b.discountPercent]),
  ),
};
