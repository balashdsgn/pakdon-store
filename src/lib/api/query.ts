import { z } from "zod";
import type { ProductQuery } from "./types";
const fields = z.object({
  sort: z.enum(["popular", "price_asc", "price_desc", "size"]).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  stock: z.enum(["1"]).optional(),
});
export function catalogQuery(
  search: URLSearchParams,
  category: string,
): ProductQuery {
  const d = fields.parse(Object.fromEntries(search));
  const optionSets: Record<string, string[]> = {};
  for (const k of [
    "cover",
    "valve",
    "width",
    "length",
    "layers",
    "series",
    "color",
    "mass",
    "thickness",
    "bubble",
    "winding",
  ]) {
    const values = search.getAll(k);
    if (values.length)
      optionSets[k] = z.array(z.string().max(80)).max(80).parse(values);
  }
  return {
    category,
    sort: d.sort,
    inStock: d.stock === "1",
    minPrice: d.minPrice,
    maxPrice: d.maxPrice,
    optionSets,
  };
}
