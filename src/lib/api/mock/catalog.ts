import { filterValue as sizeForFilter } from "@/lib/catalog/filter-grid";
import productData from "@/data/mock/products.json";
import categoryData from "@/data/mock/categories.json";
import contactData from "@/data/mock/contacts.json";
import synonymData from "@/data/mock/search-synonyms.json";
import type {
  CatalogRepository,
  Category,
  Contacts,
  Product,
  ProductListItem,
  ProductQuery,
  ProductVariant,
} from "../types";

const products = productData as Product[];
const contacts = contactData as Contacts;
const synonyms: Record<string, string> = synonymData;
const numberFormat = new Intl.Collator("ru", { numeric: true });

function tile(product: Product, variant: ProductVariant): ProductListItem {
  const query = new URLSearchParams();
  const { width, length, valve } = variant.options;
  if (width) query.set("w", width);
  if (length) query.set("l", length);
  if (valve) query.set("valve", valve);
  query.set("v", variant.id);
  return {
    id: product.id,
    slug: product.slug,
    categoryId: product.categoryId,
    name: variant.name,
    shortName: variant.shortName,
    art: variant.art,
    measurements: variant.measurements,
    packDetails: variant.packDetails,
    variantId: variant.id,
    article: variant.article,
    externalId1C: product.externalId1C,
    variantExternalId1C: variant.externalId1C,
    images: variant.images,
    pricePerUnit: variant.pricePerUnit,
    oldPricePerUnit: variant.oldPricePerUnit,
    packQty: variant.packQty,
    inStock: variant.available,
    unit: product.unit,
    packUnitLabel: product.packUnitLabel,
    badges: variant.badges,
    href: `/product/${product.slug}?${query}`,
    options: variant.options,
    priceTiers: product.priceTiers,
  };
}
const tiles = products.flatMap((product) =>
  product.variants.map((variant) => tile(product, variant)),
);
const rank = new Map(
  products.flatMap((product) =>
    product.variants.map(
      (variant) => [variant.id, variant.displayOrder ?? 1000] as const,
    ),
  ),
);
const byPopularity = (a: ProductListItem, b: ProductListItem) =>
  (rank.get(a.variantId) ?? 1000) - (rank.get(b.variantId) ?? 1000);
const counts = new Map<string, number>();
for (const item of tiles)
  counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1);
const categories: Category[] = categoryData.map((cat) => ({
  ...cat,
  productCount: counts.get(cat.id) ?? 0,
}));
function compact(text: string): string {
  return text
    .toLocaleLowerCase("ru")
    .replace(/ё/g, "е")
    .replace(/(?<=\d)\s*[xх*×]\s*(?=\d)/g, "×")
    .replace(/[^\p{L}\p{N}×.-]+/gu, " ")
    .trim();
}
export function normaliseQuery(query: string) {
  const words = compact(query).split(/\s+/).filter(Boolean);
  return words.map((word) => synonyms[word] ?? word);
}
const index = new Map(
  tiles.map((item) => {
    const category = categories.find((c) => c.id === item.categoryId);
    const family = products.find((product) => product.id === item.id);
    const words = [
      item.name,
      item.article.replace("PAD-", ""),
      item.article,
      category?.name,
      family?.name,
      family?.description,
    ];
    if (item.categoryId === "vpp-plenka") words.push("ВПП плёнка");
    return [item.variantId, compact(words.filter(Boolean).join(" "))];
  }),
);
function filterTiles(query: ProductQuery) {
  const words = query.q ? normaliseQuery(query.q) : [];
  const filters = {
    ...query.options,
    cover: query.cover ?? query.options?.cover,
    valve: query.valve ?? query.options?.valve,
    width: query.width ?? query.options?.width,
    length: query.length ?? query.options?.length,
  };
  return tiles.filter((item) => {
    if (query.category && item.categoryId !== query.category) return false;
    if (query.inStock && !item.inStock) return false;
    if (query.minPrice !== undefined && item.pricePerUnit < query.minPrice)
      return false;
    if (query.maxPrice !== undefined && item.pricePerUnit > query.maxPrice)
      return false;
    for (const [code, value] of Object.entries(filters))
      if (value && sizeForFilter(item, code) !== value) return false;
    if (
      Object.entries(query.optionSets ?? {}).some(
        ([code, values]) =>
          values.length && !values.includes(sizeForFilter(item, code) ?? ""),
      )
    )
      return false;
    const haystack = index.get(item.variantId) ?? "";
    return words.every((word) => haystack.includes(word));
  });
}
function sortTiles(items: ProductListItem[], sort: ProductQuery["sort"]) {
  if (sort === "price_asc")
    return items.sort((a, b) => a.pricePerUnit - b.pricePerUnit);
  if (sort === "price_desc")
    return items.sort((a, b) => b.pricePerUnit - a.pricePerUnit);
  if (sort === "size")
    return items.sort((a, b) => {
      const width = numberFormat.compare(
        sizeForFilter(a, "width") ?? "0",
        sizeForFilter(b, "width") ?? "0",
      );
      return (
        width ||
        numberFormat.compare(
          sizeForFilter(a, "length") ?? "0",
          sizeForFilter(b, "length") ?? "0",
        ) ||
        numberFormat.compare(a.name, b.name)
      );
    });
  return items.sort(byPopularity);
}
function integer(value: number | undefined, fallback: number, limit: number) {
  return value !== undefined && Number.isFinite(value)
    ? Math.min(limit, Math.max(1, Math.floor(value)))
    : fallback;
}
async function snapshot<T>(value: T): Promise<T> {
  if (
    process.env.MOCK_LATENCY === "true" &&
    (process.env.NODE_ENV === "development" ||
      process.env.NEXT_PUBLIC_DEMO === "true")
  ) {
    await new Promise((resolve) =>
      setTimeout(resolve, 300 + Math.floor(Math.random() * 301)),
    );
  }
  return value;
}
export const mockCatalog: CatalogRepository = {
  getCategories: () => snapshot(categories),
  getCategory: (slug) =>
    snapshot(categories.find((category) => category.slug === slug) ?? null),
  async getProducts(query = {}) {
    const items = sortTiles(filterTiles(query), query.sort);
    const pageSize = integer(
      query.pageSize,
      query.category ? Math.max(1, items.length) : 12,
      1000,
    );
    const totalPages = Math.ceil(items.length / pageSize);
    const page = integer(query.page, 1, Math.max(totalPages, 1));
    return snapshot({
      items: items.slice((page - 1) * pageSize, page * pageSize),
      total: items.length,
      page,
      pageSize,
      totalPages,
    });
  },
  getAllProducts: () => snapshot(products),
  getProduct: (slug) =>
    snapshot(products.find((product) => product.slug === slug) ?? null),
  getPopular: () =>
    snapshot(
      tiles.filter((item) => item.badges.includes("hit")).sort(byPopularity),
    ),
  getDiscounted: () =>
    snapshot(
      tiles.filter((item) => item.badges.includes("sale")).sort(byPopularity),
    ),
  getContacts: () => snapshot(contacts),
};
