import banners from "@/data/mock/banners.json";
export type Banner = (typeof banners)[number];
export async function getBanners(): Promise<Banner[]> {
  if (process.env.DATA_SOURCE !== "http") return banners;
  const r = await fetch(
    new URL("banners", process.env.API_BASE_URL?.replace(/\/?$/, "/") ?? ""),
  );
  if (!r.ok) throw Error("Не удалось получить баннеры");
  return r.json();
}
