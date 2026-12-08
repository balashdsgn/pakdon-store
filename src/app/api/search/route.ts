import { limited } from "@/lib/security/rate-limit";
import { searchInput, suggestions } from "@/lib/api/search";
export const GET = limited("search", async (req) => {
  const q = searchInput.safeParse(new URL(req.url).searchParams.get("q"));
  if (!q.success)
    return Response.json(
      { items: [], message: "Введите от 2 до 120 символов" },
      { status: 400 },
    );
  try {
    return Response.json(await suggestions(q.data));
  } catch {
    return Response.json(
      { message: "Поиск временно недоступен" },
      { status: 503 },
    );
  }
});
