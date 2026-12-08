import { it, expect } from "vitest";
import {
  bagPrice,
  defaultConfig,
  lineUnitPrice,
} from "@/lib/pricing/calculator";
it("калибрует типовой размер и понижает цену на следующем тираже", () => {
  expect(bagPrice(defaultConfig)).toBeCloseTo(3.97);
  expect(bagPrice({ ...defaultConfig, quantity: 15000 })).toBeLessThan(
    bagPrice(defaultConfig),
  );
  expect(bagPrice({ ...defaultConfig, width: 5, length: 5 })).toBe(1.8);
});
it("защищает от двойного применения скидки за фасовку", () => {
  expect(lineUnitPrice(5, 5, [{ minPacks: 5, discountPercent: 3 }])).toBe(4.85);
});
