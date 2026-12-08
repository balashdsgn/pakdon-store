import { expect, it } from "vitest";
import { money, plural } from "@/lib/money";
it("сохраняет копейки, разделяет тысячи и склоняет упаковки", () => {
  expect(money(6000)).toBe("6\u00a0000,00\u00a0₽");
  expect(
    [1, 2, 11].map((n) => plural(n, ["упаковка", "упаковки", "упаковок"])),
  ).toEqual(["упаковка", "упаковки", "упаковок"]);
});
