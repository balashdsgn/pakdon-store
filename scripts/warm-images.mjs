import { performance } from "node:perf_hooks";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3000").origin;
const headers = {};
if (process.env.DEMO_BASIC_AUTH) {
  headers.authorization =
    "Basic " + Buffer.from(process.env.DEMO_BASIC_AUTH).toString("base64");
}

async function request(path, accept) {
  const response = await fetch(new URL(path, origin), {
    headers: { ...headers, accept },
    redirect: "error",
    signal: AbortSignal.timeout(120000),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`${response.status} ${path}`);
  }
  return response;
}

function optimizerURLs(html) {
  const urls = new Set();
  for (const [tag] of html.matchAll(/<(?:img|source|link)\b[^>]*>/gi)) {
    for (const [, attribute] of tag.matchAll(
      /\b(?:src|srcset|imagesrcset|href)="([^"]+)"/gi,
    )) {
      for (const value of attribute.split(/,\s*(?=\/_next\/image\?)/)) {
        const path = value.trim().split(/\s/)[0].replaceAll("&amp;", "&");
        if (!path.startsWith("/_next/image?")) continue;
        const url = new URL(path, origin);
        if (url.searchParams.get("url")?.startsWith("/images/"))
          urls.add(url.pathname + url.search);
      }
    }
  }
  return urls;
}

async function main() {
  const start = performance.now();
  const sitemap = await (
    await request("/sitemap.xml", "application/xml")
  ).text();
  const locations = Array.from(
    sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),
    (m) => new URL(m[1].replaceAll("&amp;", "&")).pathname,
  );
  if (!locations.length) throw new Error("Sitemap не содержит страниц");
  const pages = new Set([...locations, "/cart", "/catalog"]);
  const images = new Set();
  for (const page of pages) {
    const html = await (await request(page, "text/html")).text();
    for (const url of optimizerURLs(html)) images.add(url);
  }
  if (!images.size) throw new Error("В HTML не найдены варианты изображений");
  const jobs = [...images].flatMap((url) =>
    ["image/avif", "image/webp"].map((accept) => ({ url, accept })),
  );
  console.log(
    `Страниц: ${pages.size}. Уникальных URL фото: ${images.size}. Запросов: ${jobs.length}.`,
  );
  const queue = jobs.values();
  let ready = 0,
    failed = 0;
  const cache = new Map();
  const formats = new Map();
  async function worker() {
    for (const { url, accept } of queue) {
      try {
        const response = await request(url, accept);
        if (!response.headers.get("content-type")?.startsWith("image/")) {
          await response.body?.cancel();
          throw new Error("Получен ответ без изображения");
        }
        await response.arrayBuffer();
        const status = response.headers.get("x-nextjs-cache") || "unknown";
        const type = response.headers.get("content-type").split(";")[0];
        cache.set(status, (cache.get(status) || 0) + 1);
        formats.set(type, (formats.get(type) || 0) + 1);
        ready++;
        if (ready % 100 === 0) console.log(`Прогрето ${ready}/${jobs.length}`);
      } catch (error) {
        failed++;
        console.error(`${accept} ${url}: ${error.message}`);
      }
    }
  }
  await Promise.all([worker(), worker()]);
  console.log(
    `Прогрето ${ready} из ${jobs.length} вариантов для ${images.size} URL за ${Math.round((performance.now() - start) / 1000)} с. Ошибок: ${failed}.`,
  );
  console.log(
    "Кэш Next.js",
    Object.fromEntries(cache),
    "Форматы",
    Object.fromEntries(formats),
  );
  if (failed) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
