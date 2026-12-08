/** Offline catalogue compiler. Only this script reads the supplier's public website. */
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  Badge,
  Characteristic,
  Category,
  PackUnit,
  Product,
  ProductVariant,
  SourceRecord,
  Unit,
} from "../src/lib/api/types";

import {
  axisLabel,
  categoryOption,
  presentation,
} from "./catalog-presentation";

import { gallery } from "./pakdon-gallery";
import photoIndex from "./pakdon-photo-index.json";

interface RawOffer {
  title: string;
  price: string;
  listing?: string;
  specs: Characteristic[];
}
interface Mapping {
  family: string;
  sourcePage: string | null;
  hook: string | null;
  options: Record<string, string>;
  art: string;
  article: string;
  name: string;
  price?: number;
  pack?: number;
  priceBasis?: SourceRecord["priceBasis"];
  note?: string;
  traits?: Record<string, string>;
  demo?: boolean;
  illustrated: boolean;
  badges?: Badge[];
  available?: boolean;
  rank?: number;
}
interface CatalogMap {
  families: Record<string, [string, string, string, Unit, PackUnit]>;
  variants: Mapping[];
}
const pages = [
  "home",
  "paket",
  "plenka",
  "kurerskiepaketi",
  "teplo",
  "skotch",
  "stretch",
  "shop",
];
async function compile() {
  const root = process.cwd();
  const contentDir = path.resolve(root, "src/data/mock");
  const map = JSON.parse(
    await readFile(path.resolve(root, "scripts/catalog-map.json"), "utf8"),
  ) as CatalogMap;
  const siteUrl = (page: string) =>
    `https://pakdon.ru/${page === "home" ? "" : page}`;
  function text(html: string): string {
    return html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;|&#160;/g, " ")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, "&")
      .replace(/&times;/g, "×")
      .trim();
  }
  function field(record: string, token: string): string {
    const match = record.match(
      new RegExp(
        `<div[^>]*class="[^"]*\\b${token}\\b[^"]*"[^>]*>([\\s\\S]*?)</div>`,
      ),
    );
    return match?.[1] ? text(match[1]) : "";
  }
  function normaliseLabel(label: string): string {
    return label
      .replace("Кол-во", "Количество")
      .replace("Количество слоев", "Количество слоёв")
      .replace(/теплоемкость/i, "теплоёмкость")
      .replace(/пременения/i, "применения")
      .replace(/Звукопоглащение/i, "Звукопоглощение")
      .replace(/К\/ф теплопроводности/, "Теплопроводность");
  }
  function normaliseValue(value: string): string {
    return value
      .trim()
      .replace(/пленк/gi, "плёнк")
      .replace(/гр\.?\s*\/\s*м[2²]/g, "г/м²")
      .replace(/м2\b/g, "м²")
      .replace(/ (?:п\/м|м\.п|п\.м)\.?$/g, " м")
      .replace(/ сл\.?$/g, "")
      .replace(/(\d)\.\.+([+-]?\d)/g, "$1…$2")
      .replace(/(\d) С$/, "$1 °C")
      .replace(/2-ух цветный/i, "двухцветный");
  }
  function characteristics(description: string): Characteristic[] {
    const result: Characteristic[] = [];
    let group = "Характеристики";
    for (const item of description.split("\n")) {
      const line = item.trim();
      if (line.endsWith(":")) {
        group = line.slice(0, -1).trim();
        continue;
      }
      const parts = line.match(/^([^.:]{1,55}?)\s*\.{2,}\s*(\S.{0,75})$/);
      if (parts?.[1] && parts[2])
        result.push({
          label: normaliseLabel(parts[1].trim()),
          value: normaliseValue(parts[2]),
          group,
        });
    }
    return result;
  }
  function priceOf(value: string): number {
    const number = Number(value.replace(/[^\d.,]/g, "").replace(",", "."));
    if (!Number.isFinite(number) || number <= 0)
      throw new Error(`Некорректная цена «${value}»`);
    return number;
  }
  function parsePage(html: string): Map<string, RawOffer> {
    const offers = new Map<string, RawOffer>();
    const listing = new Map<string, string>();
    for (const match of html.matchAll(
      /<a\b[^>]*\bhref="#popup:([^"]+)"[^>]*>([\s\S]*?)<\/a>/g,
    )) {
      const label = text(match[2] ?? "");
      if (match[1] && /^(?:от\s*)?\d[\d \u00a0.,]*(?:руб|₽)/i.test(label))
        listing.set(match[1], label);
    }
    for (const record of html.split(/<div\s+id="rec\d+"/)) {
      if (!record.includes("js-product-name")) continue;
      const key = record.match(/data-tooltip-hook="#popup:([^"]+)"/)?.[1];
      if (!key) continue;
      const description =
        field(record, "js-product-descr") ||
        field(record, "js-store-prod-descr") ||
        field(record, "t750__descr");
      offers.set(key, {
        title: field(record, "js-product-name"),
        price: field(record, "js-store-prod-price-val"),
        listing: listing.get(key),
        specs: characteristics(description),
      });
    }
    return offers;
  }
  const cacheArg = process.argv.indexOf("--source-dir");
  const cacheDir = cacheArg < 0 ? undefined : process.argv[cacheArg + 1];
  async function readPage(page: string) {
    if (cacheDir)
      return readFile(path.resolve(cacheDir, `${page}.html`), "utf8");
    const response = await fetch(siteUrl(page), {
      signal: AbortSignal.timeout(60000),
    });
    if (!response.ok) throw new Error(`${page}: ${response.status}`);
    return response.text();
  }
  const sources = new Map(
    await Promise.all(
      pages.map(
        async (page) => [page, parsePage(await readPage(page))] as const,
      ),
    ),
  );
  const labels: Record<string, string> = {
    width: "Ширина",
    length: "Длина",
    valve: "Клапан + клеевой слой",
    series: "Серия",
    layers: "Количество слоёв",
    bubble: "Диаметр пузыря",
    mass: "Масса рулона",
    flap: "Клапан",
    thickness: "Толщина",
    color: "Цвет",
    cover: "Исполнение",
  };
  const optionLabels: Record<string, string> = {
    with: "С клапаном",
    without: "Без клапана",
    transparent: "Прозрачный",
    kraft: "Белый крафт",
    metal: "Металлизированный",
    sheet: "Лист",
    hand: "Ручная",
    machine: "Машинная",
    clear: "Прозрачная",
    brown: "Коричневая",
    printed: "С логотипом",
    standard: "Стандартный",
    return: "Возвратный",
  };
  function display(value: string): string {
    return optionLabels[value] ?? value.replace(/^(\d+)\.(\d+)$/, "$1,$2");
  }
  function unitFor(family: string, axis: string) {
    if (axis === "mass") return "кг";
    if (axis === "thickness") return "мкм";
    if (axis === "flap" || axis === "bubble") return "мм";
    if (axis !== "width" && axis !== "length") return undefined;
    if (family === "paket-vpp" || family === "list-vpp") return "см";
    if (
      [
        "paket-vpp-kraft",
        "paket-vpp-lavsan",
        "kurerskiy-paket",
        "stretch-plenka",
      ].includes(family)
    )
      return "мм";
    if (family === "kleykaya-lenta" && axis === "width") return "мм";
    return "м";
  }
  function getVariant(row: Mapping): ProductVariant {
    const raw =
      row.sourcePage && row.hook
        ? sources.get(row.sourcePage)?.get(row.hook)
        : undefined;
    if (!row.demo && !raw)
      throw new Error(
        `В каталоге исчезла карточка ${row.sourcePage}/${row.hook}`,
      );
    const basis: SourceRecord["priceBasis"] = row.demo
      ? "demo"
      : row.price !== undefined
        ? "brief"
        : (row.priceBasis ?? "popup");
    const price =
      row.price ??
      priceOf((basis === "listing" ? raw?.listing : raw?.price) ?? "");
    const rawSpecs = raw?.specs ?? [];
    const count = rawSpecs
      .find((s) => /в (упаковке|коробке)/i.test(s.label))
      ?.value.replace(/[^\d]/g, "");
    const pack = row.pack ?? Number(count);
    if (!Number.isInteger(pack) || pack < 1)
      throw new Error(`У ${row.article} отсутствует фасовка`);
    const media = gallery(row, photoIndex);
    const available = row.available !== false;
    const variantSpecs: Characteristic[] = [];
    for (const [key, value] of Object.entries(row.options)) {
      if (
        key === "cover" &&
        ["transparent", "kraft", "metal", "sheet"].includes(value)
      )
        continue;
      const label = labels[key] ?? key;
      const unit = unitFor(row.family, key);
      const isEnvelope = ["paket-vpp-kraft", "paket-vpp-lavsan"].includes(
        row.family,
      );
      const inner = isEnvelope && (key === "width" || key === "length");
      variantSpecs.push({
        label: inner ? label + " внутри" : label,
        value: display(value) + (unit ? " " + unit : ""),
        group: "Вариант",
      });
    }
    for (const spec of rawSpecs) {
      if (/упаковке|коробке/.test(spec.label)) continue;
      if (row.hook === "d300/50") continue; // Its description belongs to a different roll.
      if (
        row.family === "kleykaya-lenta" &&
        ["Ширина", "Длина", "Намотка", "Толщина", "Цвет"].includes(spec.label)
      )
        continue;
      if (
        row.family === "kurerskiy-paket" &&
        ["Ширина", "Длина", "Клапан"].includes(spec.label)
      )
        continue;
      if (
        spec.group === "Внутренний размер" &&
        ["Ширина", "Длина"].includes(spec.label)
      )
        continue;
      if (
        spec.group === "Внешний размер" &&
        ["Ширина", "Длина"].includes(spec.label)
      ) {
        variantSpecs.push({ ...spec, label: spec.label + " снаружи" });
        continue;
      }
      if (variantSpecs.some((s) => s.label === spec.label)) continue;
      if (spec.label === "Плотность" && spec.value.endsWith(" гр")) {
        variantSpecs.push({
          ...spec,
          value: spec.value.replace(" гр", " г/м²"),
        });
        continue;
      }
      variantSpecs.push(spec);
    }
    for (const [label, value] of Object.entries(row.traits ?? {}))
      if (!variantSpecs.some((s) => s.label === label))
        variantSpecs.push({ label, value });
    if (
      row.family === "paket-vpp-kraft" &&
      !variantSpecs.some((s) => s.label === "Плотность")
    )
      variantSpecs.push({ label: "Плотность", value: "113 г/м²" });
    const source: SourceRecord = {
      url: row.sourcePage
        ? `${siteUrl(row.sourcePage)}#popup:${row.hook}`
        : null,
      priceBasis: basis,
      demo: !!row.demo,
      ...(row.note ? { note: row.note } : {}),
    };
    const badges = row.badges ?? [];
    return {
      id: row.article.toLowerCase(),
      displayOrder: row.rank,
      externalId1C: null,
      article: row.article,
      name: row.name,
      ...presentation(row, variantSpecs),
      pricePerUnit: price,
      ...(badges.includes("sale")
        ? { oldPricePerUnit: Math.round((price / 0.8) * 100) / 100 }
        : {}),
      packQty: pack,
      stock: [
        { warehouseId: "rostov", qty: available ? pack * 24 : 0 },
        { warehouseId: "krasnodar", qty: available ? pack * 12 : 0 },
      ],
      available,
      images: media,
      characteristics: variantSpecs,
      badges,
      source,
    };
  }
  const products: Product[] = [];
  for (const [
    slug,
    [categoryId, name, description, unit, packUnitLabel],
  ] of Object.entries(map.families)) {
    const mappings = map.variants
      .filter((row) => row.family === slug)
      .sort((a, b) => (a.rank ?? 100) - (b.rank ?? 100));
    const variants = mappings.map(getVariant),
      first = variants[0];
    if (!first) throw new Error(`Пустое семейство ${slug}`);
    const axisCodes = [
      ...new Set(variants.flatMap((v) => Object.keys(v.options))),
    ];
    const variantAxes = axisCodes
      .filter((code) => !(code === "cover" && slug === "kleykaya-lenta"))
      .map((code) => {
        const values = [
          ...new Set(
            variants
              .map((v) => v.options[code])
              .filter((v): v is string => !!v),
          ),
        ];
        if (values.every((v) => Number.isFinite(Number(v))))
          values.sort((a, b) => Number(a) - Number(b));
        return {
          code,
          label: labels[code] ?? code,
          unit: unitFor(slug, code),
          values: values.map((value) => ({
            value,
            label: axisLabel(code, value, display(value), unitFor(slug, code)),
          })),
        };
      });
    products.push({
      id: slug,
      externalId1C: null,
      slug,
      article: `PAD-FAMILY-${slug.toUpperCase()}`,
      name,
      shortName: first.shortName,
      art: first.art,
      measurements: first.measurements,
      packDetails: first.packDetails,
      categoryId,
      description,
      images: first.images,
      pricePerUnit: first.pricePerUnit,
      oldPricePerUnit: first.oldPricePerUnit,
      unit,
      packQty: first.packQty,
      packUnitLabel,
      badges: first.badges,
      inStock: variants.some((v) => v.available),
      priceType: "Розничная сайт",
      variantAxes,
      variants,
      characteristics: first.characteristics,
      priceTiers: [
        {
          minPacks: 5,
          discountPercent: 3,
          label: `Выгода от 5 ${packUnitLabel}`,
          tone: "green",
        },
        {
          minPacks: 10,
          discountPercent: 7,
          label: `Супервыгода от 10 ${packUnitLabel}`,
          tone: "purple",
        },
      ],
      certificates: [1, 2, 3].map((i) => ({
        title: `Сертификат ${i}`,
        fileUrl: `/docs/certificate-${i}.pdf`,
        sizeKb: 0,
      })),
      seo: { title: `${name} — ПолиАэрПак-Дон`, description },
    });
  }
  const allArticles = products.flatMap((p) => p.variants.map((v) => v.article));
  if (new Set(allArticles).size !== allArticles.length)
    throw new Error("В импорте повторяются артикулы");
  const categories: Category[] = JSON.parse(
    await readFile(path.join(contentDir, "categories.json"), "utf8"),
  );
  for (const cat of categories) {
    const families = products.filter(
      (product) => product.categoryId === cat.id,
    );
    if (
      cat.id === "vpp-plenka" &&
      !cat.filters.some((f) => f.code === "bubble")
    ) {
      cat.filters.push({ code: "bubble", label: labels.bubble!, values: [] });
    }
    for (const filter of cat.filters) {
      const available = new Map<string, string>();
      for (const family of families) {
        const axis = family.variantAxes.find((a) => a.code === filter.code);
        if (!axis) continue;
        for (const option of axis.values) {
          const toCm =
            cat.id === "paket-vpp" &&
            ["width", "length"].includes(filter.code) &&
            axis.unit === "мм";
          const value = toCm ? String(Number(option.value) / 10) : option.value;
          available.set(
            value,
            Number.isFinite(Number(value))
              ? categoryOption(value, filter.code, cat.id, axis.unit)
              : option.label,
          );
        }
      }
      filter.values = [...available].map(([value, label]) => ({
        value,
        label,
      }));
      if (filter.values.every((item) => Number.isFinite(Number(item.value)))) {
        filter.values.sort((a, b) => Number(a.value) - Number(b.value));
      }
    }
  }
  for (const [file, value] of [
    ["products", products],
    ["categories", categories],
  ] as const) {
    const output = path.join(contentDir, `${file}.json`),
      temporary = `${output}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify(value, null, 2) + "\n");
    await rename(temporary, output);
  }
  console.info(
    `Проверено страниц: ${pages.length}. Семейств: ${products.length}. Вариантов: ${allArticles.length}.`,
  );
}

compile().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
