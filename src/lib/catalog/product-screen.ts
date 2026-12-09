import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { catalog } from "@/lib/api/catalog";
import { selectVariant } from "./variant";
export type ProductRouteProps = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};
export const productBySlug = cache((slug: string) => catalog.getProduct(slug));
export async function getProductScreen({
  params,
  searchParams,
}: ProductRouteProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams ?? {}]);
  const product = await productBySlug(slug);
  if (!product) notFound();
  const initial = selectVariant(
    product,
    new URLSearchParams(
      Object.entries(query).flatMap(([k, v]) =>
        v === undefined ? [] : [[k, Array.isArray(v) ? (v[0] ?? "") : v]],
      ),
    ),
  );
  const { items } = await catalog.getProducts({
    category: product.categoryId,
    pageSize: 16,
  });
  const related = items.filter((item) => item.variantId !== initial.id);
  return {
    product,
    initialVariantId: initial.id,
    related: related.slice(0, 8),
  };
}
