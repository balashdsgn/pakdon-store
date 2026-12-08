import { load } from "cheerio";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const base = new URL(process.env.TEST_URL ?? "http://127.0.0.1:4369");
const read = async (n) =>
  JSON.parse(await readFile("src/data/mock/" + n + ".json", "utf8"));
const products = await read("products"),
  categories = await read("categories");
const corpus = [
  "/",
  "/catalog",
  "/cart",
  "/calculator",
  "/articles",
  "/wholesale",
  "/search?q=скотч",
  "/privacy",
  "/personal-data",
  "/offer",
  ...categories.map((c) => "/catalog/" + c.slug),
  ...products.map((p) => "/product/" + p.slug),
];
const urls = new Map();
const errors = [];
const pending = [...new Set(corpus)];
for (const path of pending) {
  const response = await fetch(new URL(path, base));
  if (!response.ok) {
    errors.push({ path, status: response.status });
    continue;
  }
  const $ = load(await response.text());
  $("a[href]").each((_, a) => {
    const u = new URL($(a).attr("href"), base);
    if (u.origin !== base.origin) return;
    const destination = u.pathname + u.search;
    urls.set(destination, path);
    if (u.pathname.startsWith("/articles/") && !pending.includes(u.pathname))
      pending.push(u.pathname);
  });
}
for (const p of products)
  for (const v of p.variants) {
    urls.set(
      "/product/" + p.slug + "?v=" + encodeURIComponent(v.id),
      "/catalog/" + p.categoryId,
    );
  }
const entries = [...urls];
for (let i = 0; i < entries.length; i += 8) {
  await Promise.all(
    entries.slice(i, i + 8).map(async ([path, from]) => {
      const r = await fetch(new URL(path, base), { method: "HEAD" });
      if (!r.ok) errors.push({ path, from, status: r.status });
    }),
  );
}
const robots = await (await fetch(new URL("/robots.txt", base))).text();
const res = await fetch(base),
  $ = load(await res.text());
const meta = $("meta[name=robots]").attr("content");
const headers = Object.fromEntries(
  [
    "content-security-policy",
    "x-frame-options",
    "x-content-type-options",
    "permissions-policy",
    "referrer-policy",
  ].map((k) => [k, res.headers.get(k)]),
);
const report = {
  pagesInspected: pending.length,
  internalLinks: entries.length,
  variantLinks: products.flatMap((p) => p.variants).length,
  errors,
  robots,
  meta,
  headers,
};
await mkdir("docs/quality", { recursive: true });
await writeFile("docs/quality/routes.json", JSON.stringify(report, null, 2));
console.log(
  report.pagesInspected +
    " страниц, " +
    entries.length +
    " адресов, " +
    errors.length +
    " ошибок.",
);
if (
  errors.length ||
  !meta?.includes("noindex") ||
  !robots.includes("Disallow: /")
)
  process.exitCode = 1;
