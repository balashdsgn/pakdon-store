import { expect, test, type Locator, type Page } from "@playwright/test";
import { go } from "./iteration-helpers";

const top = (locator: Locator) =>
  locator.evaluate((element) => element.getBoundingClientRect().top);

test("кнопка всех результатов остаётся на месте во время поиска", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "На телефоне кнопка закреплена в полноэкранном поиске");
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  const options = Array.from({ length: 24 }, (_, index) => ({
    label: "Пакет " + (index + 1),
    href: "/catalog/paket-vpp?sample=" + index,
    group: "Товары",
  }));
  await page.route("**/api/search?*", async (route) => {
    const query = new URL(route.request().url()).searchParams.get("q");
    if (query === "пакет") await waiting;
    if (query === "ошибка") {
      await route.fulfill({ status: 503 });
      return;
    }
    const items = query === "пакет" ? options : [];
    await route.fulfill({ json: { items, total: items.length } });
  });
  await go(page, "/");
  const input = page
    .getByRole("combobox", { name: "Поиск по магазину" })
    .filter({ visible: true })
    .first();
  await input.fill("пакет");
  const list = page.getByRole("listbox", { name: "Подсказки поиска" });
  await expect(page.locator(".suggest [role=status]")).toHaveAttribute(
    "aria-busy",
    "true",
  );
  await expect(input).toHaveAttribute("aria-expanded", "false");
  const button = page.getByRole("button", { name: /^Все\sрезультаты/ });
  const loadingY = await top(button);
  release();
  await expect(list.getByRole("option")).toHaveCount(options.length);
  await expect(input).toHaveAttribute("aria-expanded", "true");
  await expect(button).toHaveAccessibleName("Все результаты · 24");
  expect(Math.abs((await top(button)) - loadingY)).toBeLessThan(1);

  await input.press("ArrowUp");
  const last = list.getByRole("option").last();
  await expect(last).toHaveAttribute("aria-selected", "true");
  const bottom = await last.evaluate(
    (element) => element.getBoundingClientRect().bottom,
  );
  expect(bottom).toBeLessThanOrEqual((await top(button)) + 1);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await input.press("ArrowDown");
  await expect(list.getByRole("option").first()).toHaveAttribute(
    "aria-selected",
    "true",
  );

  await input.fill("пусто");
  await expect(
    page.getByText("Ничего не найдено", { exact: true }),
  ).toBeVisible();
  await expect(input).toHaveAttribute("aria-expanded", "false");
  expect(Math.abs((await top(button)) - loadingY)).toBeLessThan(1);
  await input.fill("ошибка");
  await expect(
    page.getByText("Поиск временно недоступен. Попробуйте ещё раз."),
  ).toBeVisible();
  expect(Math.abs((await top(button)) - loadingY)).toBeLessThan(1);
  await button.click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("q"))
    .toBe("ошибка");
});

async function followGrid(page: Page, action: Locator) {
  // Read rendered geometry on every browser frame until the result has settled.
  const positions = page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const started = performance.now(),
          values: number[] = [];
        let lastMovement = started,
          moved = false;
        const frame = (time: number) => {
          const current = document
            .querySelector(".ed-grid")
            ?.getBoundingClientRect().top;
          if (current !== undefined) {
            const previous = values.at(-1);
            if (previous !== undefined && Math.abs(current - previous) > 0.01) {
              lastMovement = time;
              moved = true;
            }
            values.push(current);
          }
          if ((moved && time - lastMovement > 120) || time - started > 3000)
            resolve(values);
          else requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      }),
  );
  await action.click();
  const values = await positions;
  const distance = Math.max(...values) - Math.min(...values);
  const maxStep = Math.max(
    0,
    ...values.map((value, index) =>
      Math.abs(value - (values[index - 1] ?? value)),
    ),
  );
  expect(distance).toBeGreaterThan(30);
  expect(maxStep).toBeLessThan(distance * 0.8);
  expect(new Set(values).size).toBeGreaterThan(3);
}

test("строка активных фильтров плавно сдвигает статьи в обе стороны", async ({
  page,
  isMobile,
}) => {
  await page.setViewportSize({
    width: isMobile ? 390 : 1440,
    height: isMobile ? 844 : 900,
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await go(page, "/articles");
  const grid = page.locator(".ed-grid");
  const bar = page.getByRole("group", { name: "Фильтры статей" });
  const category = bar.getByRole("button", { name: "Пакеты ВПП", exact: true });
  const firstY = await top(grid);
  const naturalGap = await page
    .locator(".ed-page")
    .evaluate((el) => parseFloat(getComputedStyle(el).rowGap));
  const belowBar = await bar.evaluate(
    (el) => el.getBoundingClientRect().bottom,
  );
  expect(Math.abs(firstY - belowBar - naturalGap)).toBeLessThan(1);
  await followGrid(page, category);
  const applied = page.getByRole("group", { name: "Применённые фильтры" });
  const clear = applied.getByRole("button", {
    name: "Убрать фильтр Пакеты ВПП",
  });
  await expect(clear).toBeVisible();
  const belowChip = await clear.evaluate(
    (el) => el.getBoundingClientRect().bottom,
  );
  expect(Math.abs((await top(grid)) - belowChip - naturalGap)).toBeLessThan(1);
  await followGrid(page, clear);
  await expect(applied).toHaveCount(0);
  await expect(category).toBeFocused();
  expect(Math.abs((await top(grid)) - firstY)).toBeLessThan(1);
});

test("при уменьшении движения фильтры статей применяются сразу и возвращают фокус", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await go(page, "/articles");
  const grid = page.locator(".ed-grid");
  const y = await top(grid);
  const topic = page.getByRole("button", { name: "Материалы", exact: true });
  await topic.focus();
  await topic.press("Enter");
  await expect(topic).toHaveAttribute("aria-pressed", "true");
  const clear = page.getByRole("button", { name: "Убрать фильтр Материалы" });
  await expect(clear).toBeVisible();
  expect(await top(grid)).toBeGreaterThan(y + 30);
  await clear.focus();
  await clear.press("Enter");
  await expect(topic).toBeFocused();
  await expect(topic).toHaveAttribute("aria-pressed", "false");
  expect(Math.abs((await top(grid)) - y)).toBeLessThan(1);
});

test("категории статей можно сочетать без ограничения и отключать по одной", async ({
  page,
}) => {
  await go(page, "/articles");
  const filters = page.getByRole("group", { name: "Фильтры статей" });
  await expect(
    filters.getByRole("button", { name: /сортировка|фильтры/i }),
  ).toHaveCount(0);
  const options = filters
    .getByRole("group", { name: "Категории товаров" })
    .getByRole("button");
  const count = await options.count();
  expect(count).toBeGreaterThanOrEqual(3);
  const cards = page.locator(".ed-card-link");
  const initial = await cards.count();
  const first = options.first();
  await first.click();
  const firstCount = await cards.count();
  expect(firstCount).toBeGreaterThan(0);
  expect(firstCount).toBeLessThan(initial);
  for (let i = 1; i < count; i++) await options.nth(i).click();
  await expect(
    filters.locator(
      '[aria-labelledby="article-categories"] [aria-pressed="true"]',
    ),
  ).toHaveCount(count);
  await expect(cards).toHaveCount(initial);
  await first.click();
  await expect(cards).toHaveCount(initial - firstCount);
  await expect(options.nth(1)).toHaveAttribute("aria-pressed", "true");
});
