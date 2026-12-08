import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { out, readJson, saveJson, sharp } from "./runtime.mjs";

const widths = [
  320, 375, 390, 430, 768, 1024, 1200, 1280, 1366, 1440, 1920, 2560, 3440, 3840,
];
const failures = [];
const check = (condition, description) => {
  if (!condition) failures.push(description);
};
const baseline = await readJson(join(out, "before/manifest.json"));
const baselineIds = [...new Set(baseline.map((r) => r.id))].sort();
const checksums = (await readFile(join(out, "before/SHA256SUMS"), "utf8"))
  .trim()
  .split("\n");
for (const line of checksums) {
  const [expected, path] = line.split(/\s+/, 2);
  const bytes = await readFile(join(out, "before", path));
  check(
    createHash("sha256").update(bytes).digest("hex") === expected,
    "Исходный снимок изменился: " + path,
  );
}
async function checkScreens(folder, ids, expectedWidths, validateRows) {
  const manifest = await readJson(join(folder, "manifest.json"));
  const observed = new Set();
  for (const row of manifest) {
    const key = row.id + "@" + row.w;
    check(!observed.has(key), "Дубликат: " + key);
    observed.add(key);
    check(
      expectedWidths.includes(row.w) && ids.includes(row.id),
      "Лишний снимок: " + key,
    );
    const file = join(folder, row.file);
    const info = await sharp(file).metadata();
    check(
      info.width === row.w && info.height >= row.h,
      "Неверные размеры: " + row.file,
    );
    // A real decode catches a damaged body even when the file header is readable.
    await sharp(file)
      .resize(8, 8, { fit: "fill" })
      .removeAlpha()
      .raw()
      .toBuffer();
    if (validateRows && (row.id === "checkout" || row.id === "empty-cart"))
      check(
        row.diagnostics.cartRows === (row.id === "checkout" ? 3 : 0),
        "Неверный состав корзины: " + key,
      );
    check(
      !(
        row.errors?.length ||
        row.diagnostics?.missing?.length ||
        row.diagnostics?.overflow
      ),
      "Диагностика: " + key,
    );
  }
  for (const id of ids)
    for (const w of expectedWidths)
      check(observed.has(id + "@" + w), "Нет снимка: " + id + "@" + w);
  return manifest.length;
}
const responsive = await checkScreens(
  join(out, "responsive"),
  baselineIds,
  widths,
  true,
);
const states = await checkScreens(
  join(out, "responsive/states"),
  [
    "state-catalog",
    "state-product",
    "state-cart",
    "state-article",
    "state-error",
  ],
  widths,
  false,
);
const changes = await readJson(join(out, "after/changes.json"));
for (const row of changes) {
  const data = baseline.find((r) => r.id === row.id && r.w === row.width);
  check(!!data, "Нет сопоставимого исходника: " + row.id);
  const relative =
    row.width + "/" + row.id + (row.afterHeight > 16383 ? ".png" : ".webp");
  const [copy, actual] = await Promise.all([
    readFile(join(out, "after", relative)),
    readFile(join(out, "responsive", relative)),
  ]);
  check(
    copy.equals(actual),
    "Копия после отличается от оригинального снимка: " + relative,
  );
}
const pairs = await readJson(join(out, "after/figma/comparison.json"));
for (const pair of pairs) {
  const actual = await sharp(join(out, pair.file)).metadata();
  check(
    actual.width === 2 * pair.width &&
      actual.height === Math.max(pair.siteHeight, pair.designHeight),
    "Искажена пара Figma: " + pair.id,
  );
}
const measurements = await Promise.all(
  ["geometry", "block-geometry"].map((n) =>
    readJson(join(out, "after/figma", n + ".json")),
  ),
);
check(
  measurements.flat().every((r) => r.actual && r.delta),
  "Есть непромеренный блок Figma",
);
const videos = await readJson(join(out, "after/video.json"));
check(
  videos.length === 12 &&
    videos.every((r) => r.status === "passed" && +r.nb_frames >= 12),
  "Неполная проверка видеозаписей",
);
check(
  changes.length === baseline.length &&
    baselineIds.length === 43 &&
    pairs.length === 25,
  "Неполный комплект исходников или сравнений",
);
const summary = {
  baselineHashMatches: checksums.length,
  baselineScreens: baseline.length,
  pages: baselineIds.length,
  widths,
  responsiveScreens: responsive,
  stateScreens: states,
  comparisons: changes.length,
  figmaPairs: pairs.length,
  figmaBlockChecks: measurements.flat().length,
  videos: videos.length,
  failures,
};
const finalBuild = await readJson(join(out, "after/environment.json"));
const axe = (
  await Promise.all(
    ["axe.json", "axe-states.json"].map((p) => readJson(join(out, "after", p))),
  )
).flat();
const shifts = await readJson(join(out, "after/cls.json"));
const geometry = await readJson(join(out, "after/geometry.json"));
const tab = await readJson(join(out, "after/keyboard.json"));
const lighthouse = {};
for (const name of ["lighthouse", "lighthouse-desktop"]) {
  const runs = await readJson(join(out, "after", name, "runs.json"));
  const medians = await readJson(join(out, "after", name, "median.json"));
  const cartRuns = runs.filter((r) => r.id === "cart");
  check(
    runs.length === 12 &&
      medians.length === 4 &&
      medians.every((r) => r.validRuns === 3) &&
      cartRuns.length === 3 &&
      cartRuns.every((r) => r.rows === 3),
    "Неполная серия " + name,
  );
  lighthouse[name] = {
    runs: runs.length,
    cartRows: cartRuns.map((r) => r.rows),
  };
}
check(axe.length === 96 && axe.every((r) => !r.error), "Неполная проверка axe");
check(
  shifts.length === 8 && shifts.every((r) => r.cls < 0.02),
  "Превышен CLS или отсутствует переход",
);
check(
  geometry.length === 304 && tab.length === 129 && tab.every((r) => !r.error),
  "Неполный обход геометрии или клавиатуры",
);
async function inventory(folder = "") {
  const list = [];
  for (const entry of (
    await readdir(join(out, folder), { withFileTypes: true })
  ).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = folder ? folder + "/" + entry.name : entry.name;
    if (path === "after/verification.json" || entry.name.startsWith("."))
      continue;
    if (entry.isDirectory()) list.push(...(await inventory(path)));
    else if (entry.isFile()) {
      const bytes = await readFile(join(out, path));
      list.push({
        file: path,
        bytes: bytes.length,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      });
    }
  }
  return list;
}
const files = await inventory();
await saveJson(join(out, "after/verification.json"), {
  ...summary,
  base: finalBuild.base,
  nextBuildId: finalBuild.nextBuildId,
  releaseFingerprint: finalBuild.releaseFingerprint,
  bundleFingerprint: finalBuild.profiles[0].bundleFingerprint,
  axeChecks: axe.length,
  clsChecks: shifts.length,
  geometryChecks: geometry.length,
  keyboardWalks: tab.length,
  lighthouse,
  checkedFiles: files.length,
  inventoryRoot: "docs/audit",
  files,
});
console.log(JSON.stringify({ ...summary, checkedFiles: files.length }));
if (failures.length) process.exitCode = 1;
