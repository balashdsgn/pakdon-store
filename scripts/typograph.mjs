// Russian typography for UI copy: binds short words, number groups and units
// with a non-breaking space so lines never end on «в», «до», «10» etc.
// Usage: node scripts/typograph.mjs [--check]
// Rules mirror src/lib/format/typo.ts (runtime version for data).
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const NB = " ";
const SHORT =
  "в|во|к|ко|с|со|и|а|о|об|обо|у|на|по|от|до|для|за|из|изо|не|ни|но|да|без|при|под|над|про|через|или|что|как|это|все|его|её|их|мы|вы|он|она|оно|они|я|же|ли|бы|то|до|ул\\.|г\\.|д\\.|пр\\.|№|т\\.\\s?е\\.|т\\.\\s?к\\.";
const UNITS =
  "₽|руб|%|шт|уп|кор|рул|см|мм|м|м²|км|кг|г|мкм|г/м²|дн|дней|дня|день|сут|слоя|слоёв|слой|лет|года|год|мин|сек|часа|часов|час|ч|отзывов|отзыва|отзыв|раз|тыс|млн|упаковок|упаковки|упаковка|штук|штуки|рулонов|рулона|рулон|заводов|завода|завод|мест|клиентов|позиций|товаров|рабочих|календарных|ФЗ";

const rules = [
  // short word + spaces → nbsp (not after a letter/digit, so «пакет в» is fine)
  [
    new RegExp(`(?<![\\p{L}\\d\\-])(${SHORT}) +(?=[\\p{L}\\d«"(№+−-])`, "giu"),
    `$1${NB}`,
  ],
  // thousands groups: 10 000, 1 000 000
  [/(\d) (?=\d{3}(?!\d))/gu, `$1${NB}`],
  // number + unit: 30 дней, 5 уп., 4,99 ₽, 50 г/м²
  // (also `${n} шт.` in template literals)
  [new RegExp(`([\\d}]) +(?=(?:${UNITS})(?![\\p{L}]))`, "gu"), `$1${NB}`],
  // dash stays with the previous word
  [/ +(—|–) /gu, `${NB}$1 `],
];

export function typograph(text) {
  let out = text;
  for (const [re, to] of rules) out = out.replace(re, to);
  return out;
}

// Scope: UI copy only. Data (src/data, src/lib) is typeset when rendered
// with typo() from src/lib/format/typo.ts, so names, option values and
// addresses sent with an order never carry non-breaking spaces.
const roots = [
  "src/components",
  "src/app",
  "src/content",
  "src/data/mock/banners.json",
];
const exts = new Set([".tsx", ".mdx", ".json"]);
const cyr = /[\p{Script=Cyrillic}]/u;
const DISPLAY =
  "title|description|label|placeholder|aria-label|alt|hint|caption|text|heading|subtitle|note|action|empty";

function* walk(path) {
  if (!statSync(path).isDirectory()) {
    if (exts.has(extname(path))) yield path;
    return;
  }
  for (const name of readdirSync(path)) yield* walk(join(path, name));
}

const fix = (s) => (cyr.test(s) ? typograph(s) : s);
const comment = /^\s*(\/\/|\/\*|\*)/;

// Only rewrite JSX text, display props and MDX prose — never code,
// comments, or values that are compared or sent to the server.
function transformSource(src, ext) {
  if (ext === ".mdx") return typograph(src);
  if (ext === ".json")
    return src.replace(/"((?:[^"\\]|\\.)*)"/g, (m, s) => `"${fix(s)}"`);
  return src
    .split("\n")
    .map((line) => {
      if (comment.test(line)) return line;
      return (
        line
          // JSX text between > and < on one line
          .replace(
            />([^<>{}\n]*[\p{Script=Cyrillic}][^<>{}\n]*)</gu,
            (m, s) => ">" + typograph(s) + "<",
          )
          // display props: title="…", label: "…", {"…"}
          .replace(
            new RegExp(
              `(\\b(?:${DISPLAY})\\s*[=:]\\s*\\{?\\s*)(["'\`])((?:(?!\\2)[^\\\\]|\\\\.)*)\\2`,
              "gu",
            ),
            (m, pre, q, s) => pre + q + fix(s) + q,
          )
          .replace(
            /(\{\s*)(["'`])((?:(?!\2)[^\\]|\\.)*)\2(\s*\})/gu,
            (m, a, q, s, b) => a + q + fix(s) + q + b,
          )
          // a whole line of JSX text (no code characters at all)
          .replace(
            /^(\s*)([\p{Script=Cyrillic}«][^\n"'`{}<>;=()]*)$/u,
            (m, ind, s) => ind + typograph(s),
          )
      );
    })
    .join("\n");
}

const check = process.argv.includes("--check");
let changed = 0;
for (const root of roots)
  for (const file of walk(root)) {
    const src = readFileSync(file, "utf8");
    const next = transformSource(src, extname(file));
    if (next !== src) {
      changed++;
      if (check) console.log("Нужны неразрывные пробелы:", file);
      else writeFileSync(file, next);
    }
  }
if (check && changed) process.exit(1);
console.log(
  check ? "Типографика: ок" : `Типографика: обновлено файлов — ${changed}`,
);
