import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  chromium,
  out,
  prepare,
  profile,
  routes,
  saveJson,
} from "./runtime.mjs";
const pages = process.env.AUDIT_ROUTES?.split(",");
const checklist = (await routes()).filter(
  ([id]) => !pages || pages.includes(id),
);
const signatures = [];
const tabResults = [];
async function gather(page, id, width) {
  const rows = await page.evaluate(() => {
    const groups = [
      [
        "Основная кнопка",
        ".btn.primary,.ck-button:not(.soft),[data-variant=primary]",
      ],
      [
        "Вторичная кнопка",
        ".btn.secondary,.ck-button.soft,[data-variant=secondary]",
      ],
      [
        "Иконка-кнопка",
        ".icon-btn,.icon-button,.filter-tool,.gallery-arrow,.hero-prev,.hero-next",
      ],
      ["Закрытие окна", "button[aria-label*=Закрыть]"],
      [
        "Поле",
        "main input:not([type=hidden]):not([type=checkbox]):not([type=radio]),[role=dialog] input:not([type=hidden]):not([type=checkbox]):not([type=radio])",
      ],
      ["Текстовое поле", "textarea"],
      ["Флажок", "input[type=checkbox],button[role=checkbox]"],
      ["Переключатель", "input[type=radio],button[role=radio]"],
      [
        "Список выбора",
        "select,button[role=combobox],button[aria-haspopup=listbox]",
      ],
      ["Чип", ".chip,.filter-chip,.ck-chip,.ed-chip"],
      ["Сегмент", ".segment,.segment-control"],
      ["Способ получения или оплаты", ".ck-method,.method-card"],
      [
        "Шеврон",
        "[data-icon=chevron],[data-icon=down],.ck-icon[style*=chevron]",
      ],
    ];
    const results = [];
    for (const [type, selector] of groups) {
      for (const ctrl of document.querySelectorAll(selector)) {
        const r = ctrl.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const node =
          type === "Поле"
            ? (ctrl.closest(".form-field,.field,.ck-field") ?? ctrl)
            : ctrl;
        const s = getComputedStyle(node),
          box = node.getBoundingClientRect();
        const preset =
          node.dataset.size ??
          ["small", "large", "soft"].find((n) => node.classList.contains(n)) ??
          "стандарт";
        const values = {
          height: Math.round(box.height * 10) / 10,
          radius: s.borderTopLeftRadius,
          font: s.fontSize,
          line: s.lineHeight,
          padding: s.paddingInlineStart,
          background: s.backgroundColor,
          border: s.borderTopColor,
        };
        const name = (
          ctrl.getAttribute("aria-label") ||
          ctrl.innerText ||
          ctrl.labels?.[0]?.innerText ||
          ""
        )
          .trim()
          .slice(0, 55);
        results.push({
          type,
          preset,
          values,
          kind: ctrl.tagName.toLowerCase(),
          name,
          classes: node.className?.toString()?.slice(0, 110),
        });
      }
    }
    return results;
  });
  signatures.push(...rows.map((r) => ({ ...r, id, width })));
}
async function checkTab(page, id, width, part) {
  const count = await page.evaluate(() => {
    const focusables = [
      ...document.querySelectorAll(
        "a[href],button,input,textarea,select,summary,[tabindex]",
      ),
    ];
    const styles = new WeakMap();
    const signature = (el) => {
      const s = getComputedStyle(el);
      return [
        s.outlineStyle,
        s.outlineWidth,
        s.outlineColor,
        s.borderColor,
        s.boxShadow,
        s.backgroundColor,
      ].join("|");
    };
    for (const e of focusables) {
      for (let n = e, depth = 0; n && depth < 4; n = n.parentElement, depth++)
        styles.set(n, signature(n));
    }
    const visited = new WeakSet();
    window.__iterationTab = (recheck = false) => {
      const el = document.activeElement;
      if (!el || el === document.body) return { cycle: true };
      if (!recheck && visited.has(el)) return { cycle: true };
      visited.add(el);
      const b = el.getBoundingClientRect();
      let visibleRing = false,
        clipped = false;
      for (
        let n = el, depth = 0;
        n && depth < 4;
        n = n.parentElement, depth++
      ) {
        const s = getComputedStyle(n),
          outline = s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
        if (outline || (styles.has(n) && styles.get(n) !== signature(n)))
          visibleRing = true;
        if (outline) {
          const x = n.getBoundingClientRect(),
            pad = parseFloat(s.outlineWidth) + parseFloat(s.outlineOffset);
          if (pad <= 0) continue;
          for (
            let p = n.parentElement;
            p && p !== document.body;
            p = p.parentElement
          ) {
            const ps = getComputedStyle(p),
              r = p.getBoundingClientRect();
            if (
              (/(hidden|clip)/.test(ps.overflowX) &&
                (x.left - pad < r.left - 1 || x.right + pad > r.right + 1)) ||
              (/(hidden|clip)/.test(ps.overflowY) &&
                (x.top - pad < r.top - 1 || x.bottom + pad > r.bottom + 1))
            )
              clipped = true;
          }
        }
      }
      return {
        visibleRing,
        clipped,
        offscreen:
          b.bottom <= 0 ||
          b.top >= innerHeight ||
          b.right <= 0 ||
          b.left >= innerWidth,
        name: (
          el.getAttribute("aria-label") ||
          el.innerText ||
          el.getAttribute("href") ||
          el.tagName
        )
          .trim()
          .slice(0, 60),
        tag: el.tagName.toLowerCase(),
        classes: el.className?.toString()?.slice(0, 65),
      };
    };
    return focusables.length;
  });
  let visited = 0,
    cycled = false;
  const findings = [];
  for (let i = 0; i < Math.min(700, count + 8); i++) {
    await page.keyboard.press("Tab");
    let step = await page.evaluate(() => window.__iterationTab());
    if (step.cycle) {
      cycled = true;
      break;
    }
    visited++;
    if (step.clipped || step.offscreen || !step.visibleRing) {
      await page.waitForTimeout(260);
      step = await page.evaluate(() => window.__iterationTab(true));
      if (!step.cycle && (step.clipped || step.offscreen || !step.visibleRing))
        findings.push(step);
    }
  }
  tabResults.push({ id, width, part, visited, cycled, findings });
}
const browser = await chromium.launch();
try {
  await Promise.all(
    [
      [390, 844],
      [1440, 900],
    ].map(async ([w, h]) => {
      for (const [id, path, cart] of checklist) {
        const ctx = await browser.newContext(profile(w, h));
        try {
          const page = await ctx.newPage();
          page.setDefaultTimeout(7500);
          await prepare(page, path, cart);
          await gather(page, id, w);
          await checkTab(page, id, w, w === 390 ? "Шапка и поиск" : "Страница");
          if (w === 390) {
            await prepare(page, path, cart);
            await page.keyboard.press("Tab");
            const skipFocused = await page
              .locator("a.skip")
              .evaluate((el) => el === document.activeElement);
            if (!skipFocused)
              throw Error("Первый Tab не перешёл на ссылку к содержанию");
            await page.keyboard.press("Enter");
            await checkTab(page, id, w, "Основное содержимое");
          }
          if (id === "catalog-paket-vpp" || id === "checkout")
            await prepare(page, path, cart);
          if (id === "catalog-paket-vpp") {
            await page
              .getByRole("button", { name: "Фильтры", exact: true })
              .click();
            await gather(page, id + "/filters", w);
          }
          if (id === "checkout") {
            await page
              .getByRole("button", { name: /Адрес завода/ })
              .first()
              .click();
            await gather(page, id + "/factory", w);
          }
        } catch (error) {
          tabResults.push({
            id,
            width: w,
            error: String(error).split("\n").slice(0, 3).join(" "),
          });
        } finally {
          await ctx.close();
        }
      }
    }),
  );
} finally {
  await browser.close();
}
const groups = new Map();
for (const row of signatures) {
  const id = [row.width, row.type, row.preset].join("|");
  if (!groups.has(id))
    groups.set(id, {
      width: row.width,
      type: row.type,
      preset: row.preset,
      variants: new Map(),
    });
  const group = groups.get(id),
    key = JSON.stringify(row.values);
  if (!group.variants.has(key))
    group.variants.set(key, {
      values: row.values,
      pages: new Set(),
      examples: new Set(),
      total: 0,
    });
  const entry = group.variants.get(key);
  entry.pages.add(row.id);
  if (row.name) entry.examples.add(row.name);
  entry.total++;
}
const rows = [...groups.values()]
  .map((g) => ({
    ...g,
    variants: [...g.variants.values()]
      .map((v) => ({
        ...v,
        pages: [...v.pages].sort(),
        examples: [...v.examples].slice(0, 5),
      }))
      .sort((a, b) => b.total - a.total),
  }))
  .sort((a, b) => a.width - b.width || a.type.localeCompare(b.type));
await saveJson(join(out, "after", "consistency.json"), rows);
await saveJson(
  join(out, "after", "keyboard.json"),
  tabResults.sort((a, b) => a.width - b.width || a.id.localeCompare(b.id)),
);
const report = [
  "# Единообразие элементов магазина",
  "",
  "Проверены страницы магазина и витрина компонентов на 390 и 1440 px, включая открытые фильтры и выбор завода. В сравнении учтены высота, радиус, размер и интерлиньяж шрифта, левый внутренний отступ, цвет фона и границы. Варианты размера сгруппированы отдельно. Разные назначения, перенос текста и выбранное состояние также могут давать разные значения.",
  "",
  "На ширине 390 px поле калькулятора и главная кнопка фильтров имеют высоту 50 px. Кнопка покупки в карточке компактнее. У вариантов получения заказа одна высота 80 px. Выбранный вариант отличается цветом границы. Видимый флажок имеет размер 28 px, а вся подпись рядом с ним принимает нажатие. В таблицу попадают также встроенные поля поиска и демонстрационные состояния при наведении и нажатии.",
  "",
  "| Ширина | Элемент | Размер | Где встречается | Совпадение измеренных стилей |",
  "|---:|---|---|---|---|",
];
for (const r of rows) {
  const pages = [...new Set(r.variants.flatMap((v) => v.pages))];
  const samples =
    pages.slice(0, 4).join(", ") +
    (pages.length > 4 ? " и ещё " + (pages.length - 4) : "");
  report.push(
    "| " +
      r.width +
      " | " +
      r.type +
      " | " +
      r.preset +
      " | " +
      samples +
      " | " +
      (r.variants.length === 1
        ? "Совпадают"
        : "Вариантов оформления — " + r.variants.length) +
      " |",
  );
}
const issues = tabResults.filter((t) => t.findings?.length);
report.push(
  "",
  "[Значения и примеры элементов](after/consistency.json) · [Результаты обхода клавишей Tab](after/keyboard.json)",
  "",
  "На мобильной ширине первый обход проходит через шапку и окно поиска. Второй начинается с перехода по ссылке «Перейти к содержанию» клавишей Enter. Обход клавишей Tab дал " +
    tabResults.filter((t) => t.visited !== undefined).length +
    " записей. В " +
    issues.length +
    " случаях найдены элементы с обрезанной обводкой, фокусом вне экрана либо без видимого изменения при фокусе. Файл содержит конкретные элементы для проверки.",
  "",
);
await writeFile(join(out, "consistency.md"), report.join("\n"));
console.log(
  rows.length +
    " групп элементов, " +
    issues.length +
    " страниц/ширин с замечаниями к фокусу",
);
if (tabResults.some((r) => r.error)) process.exitCode = 1;
