import { test, expect } from "./checkout-test";
import { fillCart, selectMethod } from "./iteration-helpers";

test("адрес допускает свободный ввод и выбор подсказки с клавиатуры", async ({
  page,
}) => {
  await fillCart(page, 1);
  await selectMethod(page, "Способ получения", "Доставка");
  const input = page.getByRole("combobox", { name: "Адрес доставки" });
  await input.fill("Краснодар");
  const list = page.getByRole("listbox", { name: "Подсказки адреса" });
  await expect(list.getByRole("option")).toHaveCount(2);
  await input.press("ArrowDown");
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(input).toHaveValue("Краснодар, ул. Сормовская, 204/2");
  await expect(input).toBeFocused();
  await input.fill("Ростов");
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(input).toHaveValue("Ростов-на-Дону, ул. Большая Садовая, 46");
  await input.fill("Москва, ул. Арбат, 14");
  await expect(list).toBeHidden();
  await expect(input).toHaveValue("Москва, ул. Арбат, 14");
  await expect(page.locator("datalist")).toHaveCount(0);
  await selectMethod(page, "Способ получения", "ПВЗ");
  await expect(page.locator(".ck-pin").first()).toBeVisible();
  expect(await page.locator(".ck-pin img").count()).toBe(0);
  await expect(
    page.locator(".ck-pin").filter({ hasText: "СДЭК" }).first(),
  ).toBeVisible();
  await selectMethod(page, "Способ получения", "Доставка");
  await expect(input).toHaveValue("Москва, ул. Арбат, 14");
});

test("способ оплаты изменяет высоту постепенно; поля и галочка доступны", async ({
  page,
  browserName,
}) => {
  await fillCart(page, 1);
  const section = page
    .locator("section.ck-method-panel")
    .filter({ has: page.getByRole("group", { name: "Способы оплаты" }) });
  const box = section.locator(".ck-method-transition");
  await section.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await box.evaluate((node) => {
    type Shift = PerformanceEntry & {
      hadRecentInput?: boolean;
      value?: number;
    };
    type Measured = HTMLElement & { __samples?: number[]; __cls?: number };
    const el = node as Measured;
    el.__samples = [];
    el.__cls = 0;
    const supports =
      PerformanceObserver.supportedEntryTypes.includes("layout-shift");
    const observer = supports
      ? new PerformanceObserver((entries) => {
          for (const entry of entries.getEntries() as Shift[])
            if (!entry.hadRecentInput) el.__cls! += entry.value ?? 0;
        })
      : undefined;
    observer?.observe({ type: "layout-shift" });
    node.closest("section")?.addEventListener(
      "change",
      () => {
        const start = performance.now();
        const sample = () => {
          if (el.dataset.motion === "size")
            el.__samples!.push(el.getBoundingClientRect().height);
          if (performance.now() - start < 775) requestAnimationFrame(sample);
          else observer?.disconnect();
        };
        requestAnimationFrame(sample);
      },
      { once: true },
    );
  });
  await selectMethod(page, "Способы оплаты", "Счёт");
  await expect(section.getByLabel("ИНН", { exact: true })).toBeVisible();
  await expect(box).not.toHaveAttribute("data-motion", /.+/);
  const measured = await box.evaluate((node) => {
    const el = node as HTMLElement & { __samples: number[]; __cls: number };
    return {
      heights: new Set(el.__samples.map(Math.round)).size,
      cls: el.__cls,
    };
  });
  expect(measured.heights).toBeGreaterThan(2);
  if (browserName === "chromium") expect(measured.cls).toBe(0);
  await selectMethod(page, "Способы оплаты", "По карте");
  const checkbox = page.getByRole("checkbox", { name: "Оплата при получении" });
  await expect(checkbox).toHaveAttribute("data-ui", "checkbox");
  await checkbox.check();
  await expect(checkbox).toBeChecked();
  const consent = page.getByRole("checkbox", { name: /Я\sдаю/ });
  await expect(consent).toHaveAttribute("data-ui", "checkbox");
  await expect(page.locator(".ck-desktop-delete")).toHaveCount(0);
});
