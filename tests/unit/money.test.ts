import { expect, it } from "vitest";
import { money, plural } from "@/lib/money";
it("скрывает нулевые копейки, разделяет тысячи и склоняет упаковки", () => {
  expect(money(6000)).toBe("6\u00a0000\u00a0₽");
  expect(money(1320)).toBe("1\u00a0320\u00a0₽");
  expect(money(4.99)).toBe("4,99\u00a0₽");
  expect(money(2362.5)).toBe("2\u00a0362,50\u00a0₽");
  expect(
    [1, 2, 11].map((n) => plural(n, ["упаковка", "упаковки", "упаковок"])),
  ).toEqual(["упаковка", "упаковки", "упаковок"]);
});
