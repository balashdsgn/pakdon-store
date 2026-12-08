import { describe, expect, it } from "vitest";
import { demoCompany } from "../../src/lib/checkout/demo-company";
import {
  swipeAxis,
  swipeOffset,
  swipeOutcome,
} from "../../src/lib/checkout/swipe";

describe("порог свайпа и направление", () => {
  it("не блокирует прокрутку и пропускает короткие движения", () => {
    expect(swipeAxis(4, 5)).toBeUndefined();
    expect(swipeAxis(7, 22)).toBe("vertical");
    expect(swipeAxis(12, 2)).toBe("horizontal");
  });
  it("различает открытие, длинный и быстрый жесты", () => {
    expect(swipeOutcome(20, 0.04, 320, 65)).toBe("close");
    expect(swipeOutcome(80, 0.12, 320, 65)).toBe("open");
    expect(swipeOutcome(192, 0.12, 320, 65)).toBe("remove");
    expect(swipeOutcome(33, 0.8, 320, 65)).toBe("remove");
    expect(swipeOutcome(3, 3, 320, 65)).toBe("close");
    expect(swipeOffset(100, 320)).toBe(100);
    expect(swipeOffset(200, 320)).toBeCloseTo(144 + 56 * 0.4);
    expect(swipeOffset(-100, 320)).toBe(-12);
  });
});

describe("демонстрационные реквизиты", () => {
  it("сохраняет три известных организации и отклоняет ошибочную контрольную сумму", () => {
    expect(demoCompany("6122017154")).toMatchObject({
      name: "ООО «ПолиАэрПак-Дон»",
      kpp: "612201001",
    });
    expect(demoCompany("7707083893")?.name).toBe("ПАО Сбербанк");
    expect(demoCompany("500100732259")?.name).toBe("ИП Иванов И. И.");
    expect(demoCompany("6122017155")).toBeNull();
  });
  it("воспроизводит карточки для произвольных корректных ИНН организаций и ИП", () => {
    for (const inn of ["7704217370", "782615535847"]) {
      const company = demoCompany(inn);
      expect(company?.name).toMatch(inn.length === 10 ? /^ООО «/ : /^ИП /);
      expect(company?.legalAddress).toBeTruthy();
      if (inn.length === 10) expect(company?.kpp).toMatch(/^\d{9}$/);
      else expect(company?.kpp).toBeUndefined();
      expect(demoCompany(inn)).toEqual(company);
    }
  });
});
