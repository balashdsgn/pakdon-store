import { catalog } from "@/lib/api/catalog";
import { catalogQuery } from "@/lib/api/query";
import { ZodError } from "zod";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ category: string }> },
) {
  const { category } = await params;
  try {
    const cat = await catalog.getCategory(category);
    if (!cat)
      return Response.json({ message: "Нет категории" }, { status: 404 });
    return Response.json(
      await catalog.getProducts(
        catalogQuery(new URL(req.url).searchParams, category),
      ),
    );
  } catch (e) {
    if (e instanceof ZodError)
      return Response.json(
        { message: "Проверьте параметры фильтров" },
        { status: 400 },
      );
    return Response.json(
      { message: "Не удалось загрузить каталог" },
      { status: 503 },
    );
  }
}
