import type { ProductListItem, Category } from "@/lib/api/types";
export function filterValue(item: ProductListItem, code: string) {
  const value = item.options[code];
  if (
    value &&
    ["width", "length"].includes(code) &&
    ["paket-vpp-kraft", "paket-vpp-lavsan"].includes(item.slug)
  )
    return String(Number(value) / 10);
  return value;
}
const numeric = new Intl.Collator("ru", { numeric: true });
export function categorySelection(
  all: ProductListItem[],
  category: Pick<Category, "filters">,
  params: URLSearchParams,
  ignored?: string,
) {
  const axes = category.filters
    .map((f) => [f.code, params.getAll(f.code)] as const)
    .filter(([axis, values]) => axis !== ignored && values.length);
  const items = all.filter(
    (item) =>
      (!params.has("stock") || item.inStock) &&
      (!params.has("minPrice") ||
        item.pricePerUnit >= Number(params.get("minPrice"))) &&
      (!params.has("maxPrice") ||
        item.pricePerUnit <= Number(params.get("maxPrice"))) &&
      axes.every(([key, values]) =>
        values.includes(filterValue(item, key) ?? ""),
      ),
  );
  switch (params.get("sort")) {
    case "price_asc":
      return items.sort((a, b) => a.pricePerUnit - b.pricePerUnit);
    case "price_desc":
      return items.sort((a, b) => b.pricePerUnit - a.pricePerUnit);
    case "size":
      return items.sort(
        (a, b) =>
          numeric.compare(
            filterValue(a, "width") ?? "",
            filterValue(b, "width") ?? "",
          ) ||
          numeric.compare(
            filterValue(a, "length") ?? "",
            filterValue(b, "length") ?? "",
          ) ||
          numeric.compare(a.name, b.name),
      );
    default:
      return items;
  }
}
export function toggleOption(
  params: URLSearchParams,
  key: string,
  value: string,
) {
  const next = new URLSearchParams(params);
  if (next.getAll(key).includes(value)) next.delete(key, value);
  else next.append(key, value);
  return next;
}
