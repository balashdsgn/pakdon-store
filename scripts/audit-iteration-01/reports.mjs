import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { out, readJson, saveJson, sharp } from "./runtime.mjs";

const sources = "docs/figma-screens";
const before = await readJson(join(out, "before/manifest.json"));
const after = await readJson(join(out, "responsive/manifest.json"));
const frames = await readJson(join(out, "after/figma/frames.json"));
const frameBefore = await readJson(join(out, "before/figma/frames.json"));
const videos = await readJson(join(out, "after/video.json"));
const stateScreens = await readJson(
  join(out, "responsive/states/manifest.json"),
);
const phaseGeometry = async (phase) => [
  ...(await readJson(join(out, phase, "figma/geometry.json"))),
  ...(await readJson(join(out, phase, "figma/block-geometry.json"))),
];
const geo = await phaseGeometry("after");
const geoBefore = await phaseGeometry("before");
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const urls = (target, paths) =>
  paths.map((path) => relative(target, path).replaceAll("\\", "/"));
const absMax = (d) => (d ? Math.max(...Object.values(d).map(Math.abs)) : null);
const labels = {
  ".head-inner": "Шапка",
  ".hero-banner": "Главный баннер",
  ".tile-window": "Плитки категорий",
  ".rail-heading": "Заголовок товарной ленты",
  ".product-card": "Первая карточка ленты",
  ".home-stack>.promo-discount": "Баннер скидки",
  ".category-hero": "Обложка категории",
  ".filters-row": "Панель фильтров",
  ".product-grid .product-card": "Первая карточка сетки",
  ".main-photo": "Главная фотография",
  ".thumbs": "Миниатюры галереи",
  ".detail-price": "Цена товара",
  ".ed-filterbar": "Фильтр статей",
  ".ed-card": "Первая карточка статьи",
  ".ed-story-hero": "Обложка статьи",
  ".ck-summary": "Состав заказа",
  ".nav-card": "Левое меню",
  ".ck-main": "Способ получения",
  Футер: "Футер",
  "Открытая панель": "Открытая панель",
};
const geom = (v, axes) =>
  v
    ? [...axes].map((a) => a + " " + Number(v[a].toFixed(1))).join(", ")
    : "Элемент не найден";
const header = (title) =>
  '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
  escape(title) +
  "</title><style>body{font:16px/1.5 system-ui;color:#172447;max-width:90rem;margin:auto;padding:1rem}a{color:#075b86}table{border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:.45rem .65rem;border-bottom:1px solid #dfe5e9}th[scope=row]{max-width:30rem}details{margin:.8rem 0}summary{cursor:pointer;padding:.6rem;background:#edf1f3}img{display:block;max-width:100%;height:auto}.scroller{overflow:auto}h2{font-size:1.25rem}</style><main><h1>" +
  escape(title) +
  "</h1>";
const reprocess = [];
for (const size of ["mobile", "desktop"]) {
  const width = size === "mobile" ? 390 : 1440;
  const folder = join(out, size);
  const pp = join(folder, "pairs");
  await mkdir(pp, { recursive: true });
  const clips = videos.filter((v) => v.size === size);
  const clipHtml =
    header("Анимации магазина · " + width + " px") +
    clips
      .map(
        (v) =>
          "<figure><figcaption>" +
          escape(v.title) +
          '</figcaption><video controls preload="metadata" playsinline style="max-width:100%;height:auto" width="' +
          Math.min(v.width, size === "mobile" ? 390 : 960) +
          '" src="' +
          escape(v.file) +
          '"></video></figure>',
      )
      .join("") +
    "</main></html>\n";
  await writeFile(join(folder, "video/index.html"), clipHtml);
  const here = frames.filter((f) => f.w === width);
  let html =
    header("Сопоставление с Figma · " + width + " px") +
    '<p><a href="video/index.html">Видеозаписи анимаций</a></p><p>В каждой паре слева макет Figma, справа снимок работающего магазина. Обе стороны имеют одинаковый масштаб. Белый низ указывает на разную высоту страниц.</p>';
  const lines = [
    "# Сверка с Figma · " + width + " px",
    "",
    "[Открыть все пары](index.html) · [Посмотреть анимации](video/index.html). На каждой паре макет слева, сборка справа. Скриншоты сняты на ширине фрейма. Под таблицей перечислены ограничения сопоставления.",
    "",
    "Координаты и размеры указаны в CSS-пикселях. x и y обозначают левую и верхнюю границы, w и h — ширину и высоту. Для каждого блока сравниваются оси, заданные в проектной карте Figma.",
    "",
    "| Экран | Блок | Макет | Было | Стало | Максимальное отклонение после |",
    "|---|---|---|---|---|---:|",
  ];
  const unavailable = [];
  for (const frame of here) {
    const ref = join(sources, frame.id.replace(":", "-") + ".png");
    const actual = frame.file && join(out, "after/figma", frame.file);
    if (!actual) {
      unavailable.push(frame.name + " " + frame.id + " — " + frame.error);
      continue;
    }
    const pairname = frame.id.replace(":", "-") + ".webp";
    const pair = join(pp, pairname);
    const [a, b] = await Promise.all([
      sharp(ref).metadata(),
      sharp(actual).metadata(),
    ]);
    if (a.width !== width || b.width !== width)
      throw Error("Некорректная ширина пары " + frame.id);
    await sharp({
      create: {
        width: width * 2,
        height: Math.max(a.height, b.height),
        channels: 3,
        background: "#ffffff",
      },
    })
      .composite([
        { input: ref, left: 0, top: 0 },
        { input: actual, left: width, top: 0 },
      ])
      .webp({ quality: 79, effort: 3 })
      .toFile(pair);
    const [p, v, o] = urls(folder, [
      pair,
      actual,
      join(
        out,
        "before/figma",
        frameBefore.find((f) => f.id === frame.id)?.file ?? frame.file,
      ),
    ]);
    const r = "../../figma-screens/" + frame.id.replace(":", "-") + ".png";
    const title = frame.name + " · " + frame.id;
    html +=
      "<details><summary>" +
      escape(title) +
      '</summary><p><a href="' +
      r +
      '">Макет</a> · <a href="' +
      o +
      '">Сборка до</a> · <a href="' +
      v +
      '">Сборка после</a></p><a href="' +
      p +
      '"><img loading="lazy" src="' +
      p +
      '" alt="Макет слева и сборка справа"></a></details>';
    const geometry = geo.filter((g) => g.frame === frame.id);
    lines.push(
      "| [" +
        frame.name +
        "](" +
        p +
        ") | Высота " +
        (frame.fullPage ? "страницы" : "снимка видимой области") +
        " | " +
        a.height +
        " | " +
        (
          await sharp(
            join(
              out,
              "before/figma",
              frameBefore.find((f) => f.id === frame.id)?.file ?? frame.file,
            ),
          ).metadata()
        ).height +
        " | " +
        b.height +
        " | " +
        (frame.fullPage
          ? Math.abs(b.height - a.height) + " px"
          : "разные области") +
        " |",
    );
    for (const g of geometry) {
      const old = geoBefore.find(
          (x) =>
            x.frame === g.frame && x.node === g.node && x.block === g.block,
        ),
        delta = absMax(g.delta);
      lines.push(
        "| " +
          frame.id +
          " | " +
          (labels[g.block] ?? g.block) +
          " | " +
          geom(g.expected, g.axes) +
          " | " +
          geom(old?.actual, g.axes) +
          " | " +
          geom(g.actual, g.axes) +
          " | " +
          (delta === null ? "—" : delta.toFixed(1) + " px") +
          " |",
      );
    }
    reprocess.push({
      id: frame.id,
      name: frame.name,
      width,
      designHeight: a.height,
      siteHeight: b.height,
      file: size + "/pairs/" + pairname,
      blockChecks: geometry.length,
      within2: geometry.filter((g) => g.delta && absMax(g.delta) <= 2).length,
    });
  }
  lines.push(
    "",
    "## Условия сравнения",
    "",
    "Скриншоты сняты в headless Chromium с окном " +
      width +
      " px и плотностью 1. Мобильные E2E используют эмуляцию Pixel 7 и iPhone 13 в Chromium и WebKit. Физические смартфоны в этой приёмке не использовались.",
    "",
    "Три товарные позиции в корзине приходят из штатных демонстрационных данных. Суммы, названия вариантов и адреса в Figma заданы дизайнером. Для карточек и списка заказов сравниваются расположение и состояния элементов.",
    "",
    "Категория показывает все товарные варианты по М‑6.4. Из-за количества карточек футер находится ниже, чем в Figma. Размеры карточек в лентах учитывают требование М‑5.2 показать часть следующей карточки. Размеры и положения остальных блоков приведены в таблице.",
    "",
  );
  if (size === "mobile")
    lines.push(
      "Фреймы 390:42297 и 390:42511 показывают открытое удаление первой и второй строки. На 390:43128 у адресов ПВЗ нет меток стоимости, на 390:43625 метки есть. Приложение использует доступные данные ПВЗ. Фрейм 390:43403 показывает фильтры прямо над картой. Открытый фильтр в сборке зафиксирован в его фактическом виде.",
      "",
      "Фрейм 390:42725 изображает всю страницу с компактной шапкой. Сборка снята в окне 390 × 844 после прокрутки, чтобы зафиксировать настоящее положение шапки. Для трёх коротких фреймов диалогов использовано окно 390 × 848.",
      "",
      "Фрейм товара 390:41185 начинается с фото. На работающем сайте перед ним расположена единая шапка по М‑2.1. Выбранный вариант имеет две товарные фотографии. Горизонтальные ленты могут доходить до краёв экрана по М‑1.5.",
      "",
    );
  if (size === "desktop")
    lines.push(
      "На макете товара 390:45381 дополнительная полоса покупки видна над галереей. В сборке она появляется при прокрутке. Первая пара показывает начальное состояние, [снимок после прокрутки на 600 px](../after/figma/390-45381-scrolled-viewport.webp) показывает полосу под шапкой.",
      "",
    );
  if (unavailable.length)
    lines.push("## Не получены", "", "- " + unavailable.join("\n- "), "");
  await writeFile(join(folder, "report.md"), lines.join("\n").trimEnd() + "\n");
  await writeFile(join(folder, "index.html"), html + "</main></html>\n");
}
await saveJson(join(out, "after/figma/comparison.json"), reprocess);
const widths = [...new Set(after.map((s) => s.w))].sort((a, b) => a - b);
const names = [...new Set(before.map((s) => s.id))];
const label = (id) => before.find((row) => row.id === id)?.label ?? id;
const visualChanges = [];
async function compareScreens(oldPath, newPath, width, viewportHeight) {
  const [a, b] = await Promise.all([
    sharp(oldPath).metadata(),
    sharp(newPath).metadata(),
  ]);
  if (a.width !== width || b.width !== width)
    throw Error("Размер снимка отличается от ширины профиля");
  const h = Math.min(a.height, b.height);
  const region = { left: 0, top: 0, width, height: h };
  const read = (p) =>
    sharp(p)
      .extract(region)
      .removeAlpha()
      .toColourspace("srgb")
      .raw()
      .toBuffer();
  const [left, right] = await Promise.all([read(oldPath), read(newPath)]);
  const viewportPixels = width * Math.min(h, viewportHeight);
  let full = 0,
    above = 0;
  for (let i = 0; i < left.length; i += 3) {
    if (
      Math.max(
        Math.abs(left[i] - right[i]),
        Math.abs(left[i + 1] - right[i + 1]),
        Math.abs(left[i + 2] - right[i + 2]),
      ) > 24
    ) {
      full++;
      if (i / 3 < viewportPixels) above++;
    }
  }
  return {
    beforeHeight: a.height,
    afterHeight: b.height,
    commonHeight: h,
    changedFirstViewport: +((100 * above) / viewportPixels).toFixed(2),
    changedCommonArea: +((100 * full) / (width * h)).toFixed(2),
  };
}
let matrix =
  header("Магазин на разных экранах") +
  '<p><a href="states/index.html">Технические состояния загрузки и ошибки</a></p>' +
  "<p>" +
  after.length +
  ' полноразмерных скриншотов. Каждая ссылка открывает страницу в исходном разрешении.</p><div class="scroller"><table><thead><tr><th>Страница</th>' +
  widths.map((w) => "<th>" + w + "</th>").join("") +
  "</tr></thead><tbody>";
let comparison =
  header("Страницы до и после изменений") +
  '<div class="scroller"><table><thead><tr><th>Страница</th>' +
  [390, 1024, 1440].map((w) => "<th>" + w + " px</th>").join("") +
  "</tr></thead><tbody>";
for (const id of names) {
  matrix += '<tr><th scope="row">' + escape(label(id)) + "</th>";
  comparison += '<tr><th scope="row">' + escape(label(id)) + "</th>";
  for (const w of widths) {
    const row = after.find((s) => s.id === id && s.w === w);
    matrix +=
      "<td>" +
      (row ? '<a href="' + row.file + '">' + w + "</a>" : "—") +
      "</td>";
    if (![390, 1024, 1440].includes(w)) continue;
    const old = before.find((s) => s.id === id && s.w === w);
    if (!row || !old) {
      comparison += "<td>—</td>";
      continue;
    }
    await mkdir(join(out, "after", String(w)), { recursive: true });
    await copyFile(
      join(out, "responsive", row.file),
      join(out, "after", row.file),
    );
    const change = await compareScreens(
      join(out, "before", old.file),
      join(out, "after", row.file),
      w,
      row.h,
    );
    visualChanges.push({ id, width: w, ...change });
    comparison +=
      '<td><a href="../before/' +
      old.file +
      '">До</a> · <a href="' +
      row.file +
      '">После</a></td>';
  }
  matrix += "</tr>";
  comparison += "</tr>";
}
const end = "</tbody></table></div></main></html>\n";
let stateIndex =
  header("Состояния загрузки и ошибки") +
  '<div class="scroller"><table><thead><tr><th>Состояние</th>' +
  widths.map((w) => "<th>" + w + "</th>").join("") +
  "</tr></thead><tbody>";
for (const id of new Set(stateScreens.map((s) => s.id))) {
  const rows = stateScreens.filter((s) => s.id === id);
  stateIndex +=
    '<tr><th scope="row">' +
    escape(id) +
    "</th>" +
    widths
      .map((w) => {
        const row = rows.find((s) => s.w === w);
        return row
          ? '<td><a href="' + row.file + '">' + w + "</a></td>"
          : "<td>—</td>";
      })
      .join("") +
    "</tr>";
}
await writeFile(join(out, "responsive/states/index.html"), stateIndex + end);
await writeFile(join(out, "responsive/index.html"), matrix + end);
await writeFile(join(out, "after/index.html"), comparison + end);
await saveJson(join(out, "after/changes.json"), visualChanges);
const changes = [
  "# Страницы до и после изменений",
  "",
  "[Открыть пары изображений](index.html). Доля изменившихся пикселей рассчитана в первом окне и на общей высоте двух скриншотов. Пиксель учитывается при расхождении больше 24 уровней хотя бы в одном канале RGB. Добавленная или убранная высота указана отдельно. Переход на новую сетку, другие переносы текста и демонстрационный номер заказа также меняют результат.",
  "",
  "| Экран | Ширина | Изменилось в первом окне | Изменилось на общей высоте | Высота до → после |",
  "|---|---:|---:|---:|---:|",
];
for (const row of visualChanges) {
  changes.push(
    "| " +
      label(row.id) +
      " | " +
      row.width +
      " px | " +
      row.changedFirstViewport +
      "% | " +
      row.changedCommonArea +
      "% | " +
      row.beforeHeight +
      " → " +
      row.afterHeight +
      " px |",
  );
}
await writeFile(join(out, "after/changes.md"), changes.join("\n") + "\n");
const discrepancies = after.flatMap((row) =>
  row.diagnostics.bannerOverlap.length ||
  row.diagnostics.clippedTitles.length ||
  row.diagnostics.overflow ||
  row.errors.length
    ? [
        {
          id: row.id,
          width: row.w,
          overflow: row.diagnostics.overflow,
          clippedTitles: row.diagnostics.clippedTitles,
          bannerOverlap: row.diagnostics.bannerOverlap,
          errors: row.errors,
        },
      ]
    : [],
);
await saveJson(join(out, "responsive/deviations.json"), discrepancies);
console.log(
  reprocess.length +
    " пар Figma, " +
    after.length +
    " скриншотов, " +
    discrepancies.length +
    " записей о геометрии",
);
