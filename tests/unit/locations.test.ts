import { describe, it, expect } from "vitest";
import {
  nearestFirst,
  previewPosition,
  type Coordinates,
} from "../../src/lib/checkout/locations";
import { carrierCodes } from "../../src/lib/schemas/checkout";
import points from "../../src/data/mock/pickup-points.json";

describe("Выбор ПВЗ", () => {
  it("у всех служб есть пункты, а у Авито есть выбор в обоих городах", () => {
    expect(new Set(points.map((p) => p.carrier))).toEqual(
      new Set(carrierCodes),
    );
    for (const city of ["Краснодар", "Ростов-на-Дону"]) {
      expect(
        points.filter((p) => p.city === city && p.carrier === "avito").length,
      ).toBeGreaterThanOrEqual(2);
    }
  });

  it("учитывает широту при сортировке и не меняет исходный порядок", () => {
    const places: { coords: Coordinates }[] = [
      { coords: [60.75, 38] },
      { coords: [60, 39] },
      { coords: [60, 38] },
    ];
    const origin: Coordinates = [60, 38];
    expect(nearestFirst(places, origin)).toEqual([
      places[2],
      places[1],
      places[0],
    ]);
    expect(places[0]?.coords).toEqual([60.75, 38]);
  });

  it("на резервной схеме центрирует точку и скрывает метки другого города", () => {
    const coords: Coordinates = [47.2558, 39.7139];
    expect(previewPosition(coords, coords)).toEqual({
      left: "50%",
      top: "50%",
    });
    expect(previewPosition([45.0353, 38.9756], coords)).toBeNull();
  });
});
