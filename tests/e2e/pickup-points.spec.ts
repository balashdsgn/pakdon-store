import { test, expect, type Page } from "./checkout-test";
import { fillCart, selectMethod } from "./iteration-helpers";

async function openPicker(page: Page) {
  await fillCart(page, 1);
  await selectMethod(page, "Способ получения", "ПВЗ");
  const field = page.getByRole("button", { name: "Выбрать ПВЗ" });
  await expect(field).toBeVisible();
  await expect(page.locator(".ck-method-panel .ck-map")).toHaveCount(0);
  await field.click();
  const picker = page.getByRole("dialog", { name: "Выбрать ПВЗ" });
  await expect(
    picker.getByRole("region", { name: "Карта адресов" }),
  ).toBeVisible();
  return picker;
}

test("ПВЗ: фильтр службы, поиск, подтверждение и отмена замены", async ({
  page,
}) => {
  const picker = await openPicker(page);
  const carriers = picker.getByRole("button", { name: /^Служба доставки/ });
  const addresses = picker.getByRole("button", { name: /^Адрес ПВЗ/ });
  const done = picker.getByRole("button", { name: "Готово" });
  const search = picker.getByRole("searchbox");
  const radios = picker.getByRole("radio");
  await carriers.click();
  await expect(radios).toHaveCount(9);
  await expect(
    picker.getByRole("radio", { name: "Яндекс Доставка" }),
  ).toBeVisible();
  await picker.getByRole("radio", { name: "Авито Доставка" }).click();
  await expect(done).toBeDisabled();
  await expect(
    picker.getByRole("button", { name: /^Авито Доставка,/ }).first(),
  ).toBeVisible();
  await expect(picker.getByRole("button", { name: /^СДЭК,/ })).toHaveCount(0);
  await addresses.click();
  await expect(radios).toHaveCount(4);
  await search.fill("краснодар");
  await expect(radios).toHaveCount(2);
  await search.fill("Авито красная 100");
  await expect(radios).toHaveCount(1);
  await radios.click();
  await expect(addresses).toContainText("Краснодар, ул. Красная, 100");
  await expect(carriers).toContainText("Авито Доставка");
  await expect(
    picker.getByRole("button", {
      name: /^Авито Доставка,.*Красная, 100/,
      pressed: true,
    }),
  ).toBeVisible();
  await done.click();
  const field = page.locator("#ck-pointId");
  await expect(field).toContainText(
    "Авито Доставка, г. Краснодар, ул. Красная, 100",
  );
  await field.click();
  await carriers.click();
  await expect(
    picker.getByRole("radio", { name: "Авито Доставка" }),
  ).toBeChecked();
  await picker.getByRole("radio", { name: "СДЭК" }).click();
  await expect(done).toBeDisabled();
  await picker.getByRole("button", { name: /^СДЭК,.*Ленина/ }).click();
  await expect(done).toBeEnabled();
  await picker.getByRole("button", { name: "Закрыть" }).click();
  await expect(picker).toHaveCount(0);
  await expect(field).toContainText(
    "Авито Доставка, г. Краснодар, ул. Красная, 100",
  );
});

test("ПВЗ: метка заполняет службу и адрес, кнопка «Назад» возвращает к карте", async ({
  page,
  isMobile,
}) => {
  const picker = await openPicker(page);
  await picker.getByRole("button", { name: /^СДЭК,.*Ленина/ }).click();
  await expect(
    picker.getByRole("button", { name: /^Служба доставки/ }),
  ).toContainText("СДЭК");
  const address = picker.getByRole("button", { name: /^Адрес ПВЗ/ });
  await expect(address).toContainText("Ленина, 43");
  await address.click();
  await expect(picker.getByRole("radio", { name: /Ленина/ })).toBeChecked();
  if (isMobile) await page.keyboard.press("Escape");
  else await picker.getByRole("button", { name: "Назад" }).click();
  await expect(address).toContainText("Ленина, 43");
  await picker.getByRole("button", { name: "Готово" }).click();
  await expect(page.locator("#ck-pointId")).toContainText(
    "СДЭК, г. Ростов-на-Дону, ул. Ленина, 43",
  );
});

test("Геолокация по кнопке центрирует карту и сортирует пункты", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 45.0325, longitude: 39.0865 });
  const picker = await openPicker(page);
  const user = picker.locator(".ck-user-pin");
  await expect(user).toHaveCount(0);
  await picker.getByRole("button", { name: "Моё местоположение" }).click();
  await expect(user).toHaveText("Вы здесь");
  await expect
    .poll(() =>
      user.evaluate((el) => {
        const pin = el.getBoundingClientRect();
        const map = el.closest(".ck-map")!.getBoundingClientRect();
        return Math.hypot(
          pin.left + pin.width / 2 - map.left - map.width / 2,
          pin.top + pin.height / 2 - map.top - map.height / 2,
        );
      }),
    )
    .toBeLessThan(2);
  await expect(picker.getByRole("button", { name: "Готово" })).toBeDisabled();
  await picker.getByRole("button", { name: "Адрес ПВЗ" }).click();
  const rows = picker.getByRole("radio");
  await expect(rows.first()).toHaveAccessibleName(
    /DPD,.*Краснодар,.*Уральская, 126/,
  );
  await expect(rows.nth(1)).toHaveAccessibleName(
    /Авито Доставка,.*Сормовская, 204/,
  );
  await picker.getByRole("searchbox").fill("СДЭК");
  await expect(rows.first()).toHaveAccessibleName(/Краснодар/);
  await expect(rows.nth(1)).toHaveAccessibleName(/Ростов-на-Дону/);
});

test("При отказе в геолокации остаётся выбор по городу", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition(_: PositionCallback, error: PositionErrorCallback) {
          error({
            code: 1,
            message: "Permission denied",
          } as GeolocationPositionError);
        },
      },
    });
  });
  const picker = await openPicker(page);
  const error = page.getByText("Не удалось определить местоположение");
  await expect(error).toHaveCount(0);
  await picker.getByRole("button", { name: "Моё местоположение" }).click();
  await expect(error).toBeVisible();
  await expect(picker.locator(".ck-user-pin")).toHaveCount(0);
  await picker.getByRole("button", { name: /^СДЭК,.*Ленина/ }).click();
  await expect(picker.getByRole("button", { name: "Готово" })).toBeEnabled();
});

test("Курьер: подтвердить адрес с карты или сохранить ручной ввод", async ({
  page,
}) => {
  await fillCart(page, 1);
  await selectMethod(page, "Способ получения", "Доставка");
  const address = page.getByRole("textbox", { name: "Адрес доставки" });
  await address.fill("Москва, ул. Арбат, 14");
  const open = page.getByRole("button", { name: "Выбрать на карте" });
  const picker = page.getByRole("dialog", { name: "Адрес доставки" });
  const pin = picker.getByRole("button", { name: /Большая Садовая/ });
  await open.click();
  await pin.click();
  await picker.getByRole("button", { name: "Закрыть" }).click();
  await expect(address).toHaveValue("Москва, ул. Арбат, 14");
  await open.click();
  await pin.click();
  await picker.getByRole("button", { name: "Готово" }).click();
  await expect(address).toHaveValue("Ростов-на-Дону, ул. Большая Садовая, 46");
});

test("Медленный ответ геолокации сортирует уже открытый список", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition(success: PositionCallback) {
          window.addEventListener(
            "test-position",
            () => {
              success({
                coords: { latitude: 45.0325, longitude: 39.0865 },
              } as GeolocationPosition);
            },
            { once: true },
          );
        },
      },
    });
  });
  const picker = await openPicker(page);
  await picker.getByRole("button", { name: "Моё местоположение" }).click();
  await picker.getByRole("button", { name: "Адрес ПВЗ" }).click();
  await expect(picker.locator(".ck-map")).toBeHidden();
  const first = picker.getByRole("radio").first();
  await expect(first).toHaveAccessibleName(/СДЭК,.*Ленина/);
  await page.evaluate(() => window.dispatchEvent(new Event("test-position")));
  await expect(first).toHaveAccessibleName(/DPD,.*Краснодар,.*Уральская, 126/);
});

test("ПВЗ — стрелки перемещают фокус в списках, Enter и пробел подтверждают выбор", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile);
  const picker = await openPicker(page);
  const carrier = picker.getByRole("button", { name: /^Служба доставки/ });
  await carrier.click();
  const options = picker.getByRole("radio");
  await options.first().focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(options.nth(2)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(options.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(carrier).toContainText("Авито Доставка");
  const addresses = picker.getByRole("button", { name: /^Адрес ПВЗ/ });
  await addresses.click();
  await options.first().focus();
  await page.keyboard.press("End");
  await expect(options.last()).toBeFocused();
  const label = await options
    .last()
    .evaluate((el) => el.parentElement!.innerText);
  await page.keyboard.press("Space");
  await expect(addresses).toContainText(label.split(", ").slice(1).join(", "));
  await expect(picker.getByRole("button", { name: "Готово" })).toBeEnabled();
});
