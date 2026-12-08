import { searchInput, suggestions } from "@/lib/api/search";
export async function GET(req: Request) {
  const q = searchInput.safeParse(new URL(req.url).searchParams.get("q"));
  if (!q.success)
    return Response.json(
      { items: [], message: "Введите от 2 до 120 символов" },
      { status: 400 },
    );
  try {
    return Response.json({ items: await suggestions(q.data) });
  } catch {
    return Response.json(
      { message: "Поиск временно недоступен" },
      { status: 503 },
    );
  }
}
