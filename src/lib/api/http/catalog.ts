import type {
  CatalogRepository,
  Category,
  Contacts,
  Paginated,
  Product,
  ProductListItem,
  ProductQuery,
} from "../types";

/** Server-side BFF adapter. The browser never receives API_BASE_URL or calls 1С. */
async function read<T>(route: string, optional: true): Promise<T | null>;
async function read<T>(route: string, optional?: false): Promise<T>;
async function read<T>(route: string, optional = false): Promise<T | null> {
  const base = process.env.API_BASE_URL;
  if (!base) throw new Error("Для HTTP-адаптера укажите API_BASE_URL");
  const response = await fetch(`${base.replace(/\/$/, "")}/${route}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (optional && response.status === 404) return null;
  if (!response.ok)
    throw new Error(`Не удалось загрузить каталог (${response.status})`);
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw new Error("Некорректный формат ответа каталога");
  return (await response.json()) as T;
}
function toQuery(query: ProductQuery) {
  const params = new URLSearchParams();
  const { options, ...topLevel } = query;
  for (const [key, value] of Object.entries({ ...options, ...topLevel }))
    if (value !== undefined) params.set(key, String(value));
  params.delete("optionSets");
  for (const [key, values] of Object.entries(query.optionSets ?? {}))
    for (const value of values) params.append(key, value);
  return params.toString();
}
export const httpCatalog: CatalogRepository = {
  getCategories: () => read<Category[]>("catalog/categories"),
  getCategory: (slug) =>
    read<Category>(`catalog/categories/${encodeURIComponent(slug)}`, true),
  getAllProducts: () => read<Product[]>("catalog/products/all"),
  getProducts: (query = {}) =>
    read<Paginated<ProductListItem>>(`catalog/products?${toQuery(query)}`),
  getProduct: (slug) =>
    read<Product>(`catalog/products/${encodeURIComponent(slug)}`, true),
  getPopular: () => read<ProductListItem[]>("catalog/products/popular"),
  getDiscounted: () => read<ProductListItem[]>("catalog/products/discounted"),
  getContacts: () => read<Contacts>("contacts"),
};
