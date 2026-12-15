import { expect, test } from "@playwright/test";
const url = "/product/paket-vpp?w=30&l=30&valve=without&v=pad-vpp-30x30-n";

test("сервер отдаёт базовый товар, клиент применяет вариант из ссылки", async ({
  browser,
  baseURL,
  page,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
  });
  try {
    const staticPage = await context.newPage();
    const first = await staticPage.goto("/product/paket-vpp");
    expect(first?.status()).toBe(200);
    const name = await staticPage.locator("h1").innerText();
    const queried = await staticPage.goto(url);
    expect(queried?.status()).toBe(200);
    await expect(staticPage.locator("h1")).toHaveText(name);
    await expect(staticPage.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/product\/paket-vpp$/,
    );
  } finally {
    await context.close();
  }
  await page.goto(url);
  await expect(page.locator("h1")).toHaveText(/30×30/);
  await expect(
    page.locator(".product-photo-surface").first().locator("svg text"),
  ).toHaveText(["30 см", "30 см"]);
});

test("выбор, условия скидки, характеристики и недоступные сертификаты", async ({
  page,
  isMobile,
}) => {
  await page.goto(url);
  const filters = page.locator(".variants fieldset");
  await filters
    .first()
    .getByRole("button", { name: "35 см", exact: true })
    .click();
  await expect(page.locator("h1")).toContainText("35×");
  await expect(page).toHaveURL(/[?&]v=pad-vpp-35/);
  await page.getByRole("button", { name: /Выгода\sот\s5/ }).click();
  await expect(page.locator(".product-tier-tip")).toHaveText(
    /−3%\sпри\sзаказе\sот\s5\sупаковок/,
  );
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Показать полностью" }).click();
  await expect(page.locator(".specs-fog")).toContainText("Артикул");
  await expect(page.locator(".certificates [aria-disabled=true]")).toHaveCount(
    3,
  );
  await expect(page.locator(".certificates a")).toHaveCount(0);
  const certificates = page.locator(".certificates");
  if (isMobile) {
    await certificates.evaluate((el) => {
      el.scrollLeft = el.scrollWidth;
    });
    await expect
      .poll(() => certificates.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(0);
  }
  await expect
    .poll(() =>
      certificates.evaluate((el) => {
        const last = el
          .querySelector("button:last-child")!
          .getBoundingClientRect();
        const rail = el.getBoundingClientRect();
        return last.right <= rail.right + 1 && last.left >= rail.left - 1;
      }),
    )
    .toBe(true);
});

test("галерея синхронизирует миниатюры, клавиатуру, зум и фокус", async ({
  page,
}) => {
  await page.goto(url);
  const trigger = page.getByRole("button", {
    name: "Открыть фотографии товара",
  });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Фотографии товара" });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Предыдущая фотография" }),
  ).toBeEnabled();
  const total = await dialog.locator(".lightbox-thumbs button").count();
  await page.keyboard.press("ArrowLeft");
  await expect(dialog.locator(".lightbox-top span")).toHaveText(
    `${total} / ${total}`,
  );
  await page.keyboard.press("ArrowRight");
  await expect(dialog.locator(".lightbox-top span")).toHaveText(`1 / ${total}`);
  await page.keyboard.press("ArrowRight");
  await expect(dialog.locator(".lightbox-top span")).toHaveText(/^2 \/ /);
  await expect(
    dialog.getByRole("button", { name: "Перейти к фото 2" }),
  ).toHaveAttribute("aria-pressed", "true");
  const image = dialog.getByRole("button", { name: "Увеличить фото" });
  await image.focus();
  await image.press("Enter");
  await expect(
    dialog.getByRole("button", { name: "Уменьшить фото" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(
    page
      .locator(".gallery")
      .getByRole("button", { name: "Фото 2", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(trigger).toBeFocused();
});

test("покупка с клавиатуры на ПК или через нижнюю панель на телефоне", async ({
  page,
}, info) => {
  await page.goto(url);
  if (info.project.use.isMobile) {
    const bar = page.locator(".product-bottom");
    await bar.getByRole("button", { name: "В корзину", exact: true }).click();
    await expect(bar.locator(".product-buy-bar")).toHaveAttribute(
      "data-filled",
      "true",
    );
    await bar.getByRole("button", { name: "Увеличить количество" }).click();
    await expect(bar.locator(".step-count")).toContainText("2");
    await bar.locator(".step-count").click();
    await expect(page).toHaveURL(/\/product\//);
    return;
  }
  await page
    .locator(".detail-actions")
    .getByRole("button", { name: "Добавить в корзину" })
    .click();
  const field = page
    .locator(".detail-actions")
    .getByRole("textbox", { name: "Количество упаковок" });
  await field.fill("12 уп.");
  await field.press("Enter");
  await expect(field).toHaveValue("12");
  await expect(
    page.locator(".product-tier-tags .purple[data-active=true]"),
  ).toContainText("Супервыгода");
  await field.fill("50");
  await field.press("Escape");
  await expect(field).toHaveValue("12");
  await field.focus();
  await field.press("Shift+ArrowUp");
  await field.press("Enter");
  await expect(field).toHaveValue("22");
  await field.fill("12345");
  await field.press("Enter");
  await expect(field).toHaveValue("9999");
  await expect(page.getByText(/Максимум\s9\s999/)).toBeVisible();
  const undo = page.getByRole("button", { name: "Отменить", exact: true });
  const add = page
    .locator(".detail-actions")
    .getByRole("button", { name: "Добавить в корзину" });
  for (const key of ["Enter", "Tab"]) {
    await field.fill("");
    await field.press(key);
    await expect(add).toBeVisible();
    await expect(undo).toBeVisible();
    await undo.click();
    await expect(field).toHaveValue("9999");
    await expect(undo).toHaveCount(0);
  }
});

test("страница товара сохраняет фотографию, выбранную в карточке", async ({
  page,
}) => {
  await page.goto("/catalog/paket-vpp");
  const card = page.locator(".product-grid .product-card").first();
  const second = card.getByRole("button", { name: "Фото 2", exact: true });
  await second.click();
  await expect(second).toHaveAttribute("aria-pressed", "true");
  await card.locator("h3 a").click();
  await expect(page).toHaveURL(/\/product\//);
  await expect(page.locator(".gallery").getByRole("button", { name: "Фото 2", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("полноэкранная подложка покрывает шапку и плавающие кнопки с первого кадра", async ({
  page,
}) => {
  await page.goto("/catalog/paket-vpp");
  await page.locator(".product-grid .photo-link").first().click();
  const open = page
    .getByRole("button", { name: "Открыть фотографии товара" })
    .first();
  await expect(open).toBeVisible();
  const firstFrame = page.evaluate(
    () =>
      new Promise<{
        modal: boolean;
        covers: boolean[];
        backdrop: number;
        photo: number;
        controls: number;
      }>((resolve) => {
        const observer = new MutationObserver(() => {
          const dialog = document.querySelector<HTMLDialogElement>(
            "dialog.lightbox:modal",
          );
          if (!dialog) return;
          observer.disconnect();
          const centers = [".site-head", ".floating-dock"].map((selector) => {
            const box = document
              .querySelector(selector)!
              .getBoundingClientRect();
            return [
              Math.min(innerWidth - 1, Math.max(1, box.right - 6)),
              Math.min(innerHeight - 1, Math.max(1, box.bottom - 6)),
            ];
          });
          resolve({
            modal: dialog.matches(":modal"),
            covers: centers.map(([x, y]) =>
              dialog.contains(document.elementFromPoint(x!, y!)),
            ),
            backdrop: Number(getComputedStyle(dialog, "::backdrop").opacity),
            photo: Number(
              getComputedStyle(dialog.querySelector(".lightbox-window")!)
                .opacity,
            ),
            controls: Number(
              getComputedStyle(dialog.querySelector(".lightbox-top")!).opacity,
            ),
          });
        });
        observer.observe(document.body, {
          subtree: true,
          attributes: true,
          childList: true,
        });
      }),
  );
  await open.click();
  const first = await firstFrame;
  expect(first.modal).toBe(true);
  expect(first.covers).toEqual([true, true]);
  expect(first.backdrop).toBeGreaterThan(0);
  expect(first.photo).toBe(0);
  expect(first.controls).toBe(0);
  const dialog = page.locator("dialog.lightbox");
  await expect(dialog.locator(".lightbox-window")).toHaveCSS("opacity", "1");
  await dialog.getByRole("button", { name: "Закрыть", exact: true }).click();
  await expect(dialog).toHaveCount(0);
});
