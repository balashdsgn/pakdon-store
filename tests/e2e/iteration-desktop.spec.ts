import { expect, test, type Locator } from "@playwright/test";
import { fillCart, go } from "./iteration-helpers";

test.skip(({ isMobile }) => !!isMobile, "Настольная приёмка");

test("масштаб проходит границу 1199/1200 плавно и заполняет монитор 2560", async ({
  page,
}) => {
  await go(page, "/");
  const font = () =>
    page
      .locator("html")
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  await page.setViewportSize({ width: 1199, height: 900 });
  const a = await font();
  await page.setViewportSize({ width: 1200, height: 900 });
  const b = await font();
  expect(Math.abs(b / a - 1)).toBeLessThanOrEqual(0.1);
  await page.setViewportSize({ width: 2560, height: 1440 });
  const grid = await page.locator(".site-grid").boundingBox();
  expect(Math.abs(grid!.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(grid!.width - 2560)).toBeLessThanOrEqual(1);
});

test("плашка каталога перемещается до получения новой страницы", async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((r) => {
    release = r;
  });
  await page.route(
    (url) => url.pathname === "/calculator",
    async (route) => {
      await gate;
      await route.continue().catch(() => undefined);
    },
  );
  try {
    await go(page, "/catalog/paket-vpp");
    const nav = page.locator(".nav-card:visible").first();
    const item = nav.locator('a[href="/calculator"]');
    await item.click({ noWaitAfter: true });
    await page.waitForTimeout(400);
    const box = await item.boundingBox(),
      pill = await nav.locator(".nav-pill").last().boundingBox();
    expect(pill, "До ответа в меню должна быть плашка").toBeTruthy();
    expect(Math.abs(pill!.y - box!.y)).toBeLessThan(4);
    expect(Math.abs(pill!.height - box!.height)).toBeLessThan(4);
    await expect(page.getByRole("heading", { level: 1 })).not.toContainText(
      /Калькулятор/,
    );
  } finally {
    release();
  }
  await expect(page).toHaveURL(/\/calculator$/);
});

test("очистка поиска возвращает курсор в пустое поле", async ({ page }) => {
  await go(page, "/");
  const input = page
    .getByLabel("Поиск по магазину", { exact: true })
    .filter({ visible: true })
    .first();
  await input.fill("пакет");
  await page
    .getByRole("button", { name: "Очистить поиск", exact: true })
    .click();
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
});

test("стрелки товарной ленты видны без наведения и обозначают край", async ({
  page,
}) => {
  await go(page, "/");
  await page.mouse.move(1, 1);
  const nav = page.locator(".product-rail .rail-nav").first();
  const prev = nav.getByRole("button").first(),
    next = nav.getByRole("button").last();
  const opacity = (el: Locator) =>
    el.evaluate((e) => {
      let value = 1;
      for (let p: Element | null = e; p; p = p.parentElement)
        value *= Number(getComputedStyle(p).opacity);
      return value;
    });
  expect(await opacity(prev)).toBeGreaterThan(0.1);
  expect(await opacity(next)).toBeGreaterThan(0.1);
  await expect(prev).toHaveAttribute("aria-disabled", "true");
  await next.click();
  await expect(prev).not.toHaveAttribute("aria-disabled", "true");
  for (
    let i = 0;
    i < 20 && (await next.getAttribute("aria-disabled")) !== "true";
    i++
  ) {
    await next.click();
    await page.waitForTimeout(160);
  }
  await expect(next).toHaveAttribute("aria-disabled", "true");
  expect(await opacity(next)).toBeGreaterThan(0.1);
});

test("модальные фильтры считают варианты и анимируют уходящие карточки", async ({
  page,
}) => {
  await go(page, "/catalog/paket-vpp");
  await page.getByRole("button", { name: "Фильтры", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: /Фильтры/ });
  await expect(dialog).toBeVisible();
  const apply = dialog.getByRole("button", {
    name: /Показать\s+[\d\s]+\s+товар/,
  });
  const prior = await apply.innerText();
  await dialog
    .getByRole("button", { name: /Белый\sкрафт/i })
    .first()
    .click();
  await expect(apply).not.toHaveText(prior);
  await apply.evaluate((el) =>
    Promise.allSettled(
      el.getAnimations({ subtree: true }).map((a) => a.finished),
    ),
  );
  const sample = await apply.evaluateHandle((button) => ({
    value: new Promise<{ id: string; opacity: number }[]>((resolve) => {
      button.addEventListener(
        "click",
        () => {
          const grid = document.querySelector(".catalog-grid")!;
          const original = grid.querySelectorAll<HTMLElement>("[data-card]");
          const intermediate = new Map<string, number>();
          const deadline = performance.now() + 2200;
          function frame() {
            let detached = false;
            for (const card of original) {
              if (!card.isConnected) {
                detached = true;
                continue;
              }
              let opacity = 1;
              for (
                let node: Element | null = card;
                node && node !== grid;
                node = node.parentElement
              ) {
                opacity *= Number(getComputedStyle(node).opacity);
              }
              if (opacity > 0 && opacity < 1)
                intermediate.set(card.dataset.card!, opacity);
            }
            if (detached || performance.now() >= deadline) {
              resolve(
                Array.from(intermediate, ([id, opacity]) => ({ id, opacity })),
              );
            } else requestAnimationFrame(frame);
          }
          requestAnimationFrame(frame);
        },
        { once: true },
      );
    }),
  }));
  await apply.click();
  const middle = await sample.evaluate((box) => box.value);
  await sample.dispose();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/cover=kraft/);
  await expect
    .poll(() =>
      page
        .locator(".product-grid .product-card")
        .allTextContents()
        .then((xs) => xs.length > 0 && xs.every((x) => /крафт/i.test(x))),
    )
    .toBe(true);
  const remain = await page
    .locator(".product-grid [data-card]")
    .evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.card));
  expect(
    middle.some(
      (row) => !remain.includes(row.id) && row.opacity > 0 && row.opacity < 1,
    ),
  ).toBe(true);
});

test("галерея закрепляется под шапкой и видимой панелью товара", async ({
  page,
}) => {
  await go(page, "/product/paket-vpp");
  await page.evaluate(() => scrollBy(0, 600));
  await page.waitForTimeout(350);
  const report = await page
    .locator(".main-photo")
    .first()
    .evaluate((photo) => {
      let holder: Element | null = photo;
      while (holder && getComputedStyle(holder).position !== "sticky")
        holder = holder.parentElement;
      if (!holder) return null;
      const sticky = holder.getBoundingClientRect(),
        target = parseFloat(getComputedStyle(holder).top);
      const header = document
        .querySelector("header.site-head")!
        .getBoundingClientRect();
      return { y: sticky.top, target, head: header.bottom };
    });
  expect(report).toBeTruthy();
  expect(Math.abs(report!.y - report!.target)).toBeLessThanOrEqual(4);
  expect(report!.y).toBeGreaterThanOrEqual(report!.head - 1);
});

test("количество в товаре применяется по Enter и восстанавливается по Escape", async ({
  page,
}) => {
  await go(page, "/product/paket-vpp");
  const buy = page
    .locator(".detail-actions")
    .getByRole("button", { name: /Добавить\sв\sкорзину/ });
  if (await buy.isVisible()) await buy.click();
  const input = page
    .locator(
      "main input[inputmode=numeric]:visible,main input[type=number]:visible",
    )
    .first();
  await input.fill("12");
  await input.press("Enter");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("pad-shop-cart-v1")!).state.lines[0]
            ?.packs,
      ),
    )
    .toBe(12);
  await input.fill("43");
  await input.press("Escape");
  await expect(input).toHaveValue("12");
  await go(page, "/cart");
  await expect(page.locator(".ck-line").first()).toContainText(/12\s*уп/);
});

test("лайтбокс поддерживает обе стрелки, Escape и возврат фокуса", async ({
  page,
}) => {
  await go(page, "/product/paket-vpp");
  const opener = page.getByRole("button", {
    name: /Открыть\sфотографии\sтовара/,
  });
  await opener.focus();
  await opener.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(/1\s*\/\s*\d+/);
  await page.keyboard.press("ArrowRight");
  await expect(dialog).toContainText(/2\s*\/\s*\d+/);
  await page.keyboard.press("ArrowLeft");
  await expect(dialog).toContainText(/1\s*\/\s*\d+/);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("содержание отмечает каждый выбранный раздел, включая последний", async ({
  page,
}) => {
  await go(page, "/articles/kak-vybrat-razmer-puzyrchatogo-paketa");
  const nav = page
    .locator("nav:visible")
    .filter({ has: page.getByRole("heading", { name: /Содержание/ }) })
    .first();
  const links = nav.locator('a[href^="#"]');
  const count = await links.count();
  expect(count).toBeGreaterThan(2);
  for (let i = 0; i < count; i++) {
    const a = links.nth(i);
    await a.click();
    await page.waitForTimeout(1000);
    expect(await a.getAttribute("aria-current")).toMatch(/location|true|step/);
  }
});

test("у промокода и полного описания есть промежуточная высота при раскрытии", async ({
  page,
}) => {
  const measure = async (trigger: Locator) => {
    const handle = await trigger.evaluateHandle((el) => ({
      value: new Promise<number[]>((resolve) => {
        el.addEventListener(
          "click",
          () => {
            const samples: number[] = [],
              start = performance.now();
            function sample() {
              const id = el.getAttribute("aria-controls");
              samples.push(
                (id &&
                  document.getElementById(id)?.getBoundingClientRect()
                    .height) ||
                  0,
              );
              if (performance.now() - start > 700) resolve(samples);
              else requestAnimationFrame(sample);
            }
            sample();
          },
          { capture: true, once: true },
        );
      }),
    }));
    await trigger.click();
    const heights = await handle.evaluate((box) => box.value);
    await handle.dispose();
    const end = heights.at(-1) ?? 0;
    expect(end).toBeGreaterThan(2);
    expect(heights.some((h) => h > 1 && h < end - 1)).toBe(true);
  };
  await fillCart(page, 1);
  await measure(page.getByRole("button", { name: "Промокод", exact: true }));
  await go(page, "/product/paket-vpp");
  await measure(page.getByRole("button", { name: /Показать\sполностью/ }));
});
