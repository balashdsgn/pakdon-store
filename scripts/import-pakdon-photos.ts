/** Read-only supplier import. Selectors are scoped to a product's own Tilda popup. */
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { load } from "cheerio";
import sharp from "sharp";
import { gallery } from "./pakdon-gallery";
import type { ImageAsset, Product } from "../src/lib/api/types";
import rulesJson from "./pakdon-photo-selections.json";
import map from "./catalog-map.json";

interface Selection {
  page: string;
  hook: string;
  original: string;
  sha256: string;
  alt: string;
  arts?: string[];
  articles?: string[];
  closeUp?: boolean;
}
const pages = [
  "paket",
  "plenka",
  "kurerskiepaketi",
  "teplo",
  "skotch",
  "stretch",
  "home",
];
const rules: Selection[] = rulesJson;
const digest = (buffer: Buffer) =>
  createHash("sha256").update(buffer).digest("hex");
function option(flag: string) {
  const index = process.argv.indexOf(flag);
  return index < 0 ? undefined : process.argv[index + 1];
}
async function fetchFile(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return Buffer.from(await response.arrayBuffer());
}
function original(value?: string) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (!/^(static|thb)\.tildacdn\.(com|net|ru)$/.test(url.hostname)) return;
    url.hostname = "static.tildacdn.com";
    url.pathname = url.pathname.replace(/\/-\/.*?\/([^/]+)$/, "/$1");
    return url.href;
  } catch {
    return;
  }
}
async function inspectPage(page: string) {
  const local = option("--source-dir");
  const html = local
    ? await readFile(path.join(local, `${page}.html`))
    : await fetchFile(`https://pakdon.ru/${page === "home" ? "" : page}`);
  const $ = load(html.toString());
  const result = new Map<string, Set<string>>();
  for (const popup of $("[data-tooltip-hook^='#popup:']").toArray()) {
    const box = $(popup);
    const hook = box.attr("data-tooltip-hook")!.slice(7);
    if (!box.find(".js-product-name").length) continue;
    const urls = new Set<string>();
    for (const image of box
      .find(
        ".t-slds__item [data-original], .t-slds__item [data-img-zoom-url], .t-slds__item [style*=background-image]",
      )
      .toArray()) {
      const node = $(image);
      const css = node
        .attr("style")
        ?.match(/background-image\s*:\s*url\(['"]?([^'"()\s]+)/i)?.[1];
      const url = original(
        node.attr("data-img-zoom-url") ?? node.attr("data-original") ?? css,
      );
      if (url) urls.add(url);
    }
    result.set(hook, urls);
  }
  return [page, result] as const;
}
async function run() {
  const sectionPhotos = new Map(await Promise.all(pages.map(inspectPage)));
  for (const row of map.variants) {
    if (
      row.sourcePage &&
      row.hook &&
      !sectionPhotos.get(row.sourcePage)?.has(row.hook)
    ) {
      throw new Error(
        `В разделе ${row.sourcePage} не найден товар ${row.hook}`,
      );
    }
  }
  const output = "public/images/pakdon";
  const cache = option("--originals-dir");
  await mkdir(output, { recursive: true });
  const records = [];
  const byHash = new Map<string, ImageAsset>();
  const sequence = new Map<string, number>();
  for (const rule of rules) {
    const popup = sectionPhotos.get(rule.page)?.get(rule.hook);
    if (!popup?.has(rule.original))
      throw new Error(
        `Фото исчезло из ${rule.page}#popup:${rule.hook}: ${rule.original}`,
      );
    const bytes = cache
      ? await readFile(path.join(cache, rule.sha256))
      : await fetchFile(rule.original);
    if (digest(bytes) !== rule.sha256)
      throw new Error(
        `Завод изменил фотографию. Проверьте изображение ${rule.original}`,
      );
    const { data, info } = await sharp(bytes)
      .rotate()
      .resize({ width: 1200 })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    const webpSha256 = digest(data);
    let asset = byHash.get(webpSha256);
    if (!asset) {
      const family = map.variants.find(
        (row) => row.sourcePage === rule.page && row.hook === rule.hook,
      )?.family;
      if (!family) throw new Error(`Неизвестный владелец фото ${rule.hook}`);
      const number = (sequence.get(family) ?? 0) + 1;
      sequence.set(family, number);
      const name = `${family}-${number}.webp`;
      await writeFile(path.join(output, name), data);
      asset = {
        src: `/images/pakdon/${name}`,
        alt: rule.alt,
        width: info.width,
        height: info.height,
      };
      byHash.set(webpSha256, asset);
    }
    records.push({ ...rule, asset, webpSha256 });
  }
  const destination = "scripts/pakdon-photo-index.json";
  const temp = `${destination}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(records, null, 2) + "\n");
  await rename(temp, destination);
  const catalogPath = "src/data/mock/products.json";
  const products: Product[] = JSON.parse(await readFile(catalogPath, "utf8"));
  const mappings = new Map(map.variants.map((row) => [row.article, row]));
  for (const product of products) {
    for (const variant of product.variants) {
      const row = mappings.get(variant.article);
      if (!row) throw new Error(`Неизвестный артикул ${variant.article}`);
      variant.images = gallery(row, records);
    }
    product.images = product.variants[0]!.images;
  }
  const catalogTemp = `${catalogPath}.${process.pid}.tmp`;
  await writeFile(catalogTemp, JSON.stringify(products, null, 2) + "\n");
  await rename(catalogTemp, catalogPath);
  console.info(
    `Проверено страниц: ${pages.length}. Уникальных фотографий: ${byHash.size}.`,
  );
}
run().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
