import { catalog } from "@/lib/api/catalog";

export async function GET() {
  const products = await catalog.getPopular();
  return Response.json(products.slice(0, 6));
}
