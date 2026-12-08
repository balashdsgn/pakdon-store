import { z } from "zod";
import type { ProductQuery } from "./types";
const fields = z.object({
  sort: z.enum(["popular", "price_asc", "price_desc", "size"]).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  page: z.coerce.number().int().min(1).max(1000).optional(),
  limit: z.coerce.number().int().min(1).max(120).optional(),
  stock: z.enum(["1"]).optional(),
});
export function catalogQuery(
  search: URLSearchParams,
  category: string,
): ProductQuery {
  const d = fields.parse(Object.fromEntries(search));
  const options: Record<string, string> = {};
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
  ]) {
    const v = search.get(k);
    if (v) options[k] = z.string().max(80).parse(v);
  }
  return {
    category,
    sort: d.sort,
    page: d.page,
    pageSize: d.limit ?? 12,
    inStock: d.stock === "1",
    minPrice: d.minPrice,
    maxPrice: d.maxPrice,
    options,
  };
}
