import { expect, test } from "@playwright/test";

test("калькулятор сохраняет масштаб пакета, меняет клапан и передаёт расчёт в корзину", async ({
  page,
  isMobile,
}) => {
  await page.goto("/calculator");
  const calculator = page.locator(".calculator"),
    drawing = calculator.getByRole("img", { name: /Пакет\sВПП/ });
  await expect(drawing).toBeVisible();
  const layer = drawing.locator("img.bag-photo");
  const original = await layer.boundingBox();
  expect(original).toBeTruthy();
  await calculator.getByRole("spinbutton", { name: "Ширина, см" }).fill("30");
  await calculator.getByRole("spinbutton", { name: "Длина, см" }).fill("40");
  await expect(drawing).toHaveAccessibleName(/Ширина\s30\sсм,\sдлина\s40\sсм/);
  expect(await layer.boundingBox()).toEqual(original);
  const control = calculator.getByRole(isMobile ? "button" : "combobox", {
    name: /^Клеевой\sклапан/,
  });
  await control.click();
  const option = page.getByRole(isMobile ? "button" : "option", {
    name: "Без клапана",
    exact: true,
  });
  await option.click();
  await expect(drawing.locator("img")).toHaveCount(1);
  await expect
    .poll(() =>
      layer.evaluate((img: HTMLImageElement) =>
        img.currentSrc ? new URL(img.currentSrc).searchParams.get("url") : null,
      ),
    )
    .toBe("/images/calculator/without-flap.webp");
  await expect(layer).toHaveCSS("opacity", "1");
  await expect(drawing.locator(".bag-liner")).toHaveCSS("opacity", "0");
  expect(await layer.boundingBox()).toEqual(original);
  await calculator
    .getByRole("button", { name: "Добавить в корзину", exact: true })
    .click();
  await expect(
    page.getByText("Товар добавлен в корзину", { exact: true }),
  ).toBeVisible();
  await calculator
    .getByRole("button", { name: "Перейти в корзину", exact: true })
    .click();
  await expect(page).toHaveURL(/\/cart$/);
  const line = page.locator(".ck-line");
  await expect(line).toHaveCount(1);
  await expect(line).toContainText(/1\s?000/);
  await expect(line).toContainText("30×40");
  await expect(line).toContainText("без клапана", { ignoreCase: true });
  await expect(line.locator(".ck-photo img")).toBeVisible();
  await line.locator(".ck-photo").click();
  const details = page.getByRole("dialog", { name: "Пакет по вашим размерам" });
  await expect(details).toContainText("30×40");
  await expect(details).toContainText("без клапана", { ignoreCase: true });
});

test("помощь с подбором получает текущий расчёт или открывает форму заявки", async ({
  page,
}) => {
  await page.goto("/calculator");
  const calculator = page.locator(".calculator");
  await calculator.getByRole("spinbutton", { name: "Ширина, см" }).fill("33");
  await calculator.getByRole("spinbutton", { name: "Тираж, шт." }).fill("2500");
  await calculator.getByRole("textbox", { name: "Промокод" }).fill("PAK10");
  await page.evaluate(() => {
    window.addEventListener(
      "pakdon:assistant",
      (event) => {
        sessionStorage.setItem(
          "calc-probe",
          JSON.stringify((event as CustomEvent).detail),
        );
        event.preventDefault();
      },
      { once: true },
    );
  });
  await calculator.getByRole("button", { name: "Помощь с подбором" }).click();
  const context = await page.evaluate(() =>
    JSON.parse(sessionStorage.getItem("calc-probe") ?? "null"),
  );
  if (context || process.env.NEXT_PUBLIC_ASSISTANT_ENABLED === "true") {
    expect(context).toEqual({
      source: "calculator",
      config: {
        width: 33,
        length: 20,
        quantity: 2500,
        color: "transparent",
        valve: "adhesive",
        density: 50,
        promoCode: "PAK10",
      },
    });
  } else {
    await expect(
      page.getByRole("dialog", { name: "Помощь с подбором" }),
    ).toBeVisible();
  }
});

test("цвет и клапан выбирают одну из шести иллюстраций одинакового размера", async ({
  page,
  isMobile,
}) => {
  await page.goto("/calculator");
  const calculator = page.locator(".calculator");
  const displayed = calculator.locator("img.bag-photo");
  const drawingBox = () =>
    displayed.evaluate((el) => {
      const { x, y, width, height } = (
        el.closest("foreignObject") as SVGGraphicsElement
      ).getBBox();
      return { x, y, width, height };
    });
  const original = await drawingBox();
  async function pick(label: string, option: string) {
    await calculator
      .getByRole(isMobile ? "button" : "combobox", {
        name: new RegExp("^" + label),
      })
      .click();
    await page
      .getByRole(isMobile ? "button" : "option", { name: option, exact: true })
      .click();
  }
  for (const [color, prefix] of [
    ["Прозрачный", ""],
    ["Белый", "white-"],
    ["Металлизированный", "silver-"],
  ] as const) {
    await pick("Цвет", color);
    for (const [option, shape] of [
      ["Без клапана", "without"],
      ["Клапан + клеевой слой", "with"],
    ] as const) {
      await pick("Клеевой клапан", option);
      const file =
        prefix +
        shape +
        (prefix === "silver-" ? "-q80" : prefix ? "" : "-flap") +
        ".webp";
      await expect
        .poll(() =>
          displayed.evaluate(
            (el: HTMLImageElement) =>
              el.currentSrc && new URL(el.currentSrc).searchParams.get("url"),
          ),
        )
        .toBe("/images/calculator/" + file);
      expect(await drawingBox()).toEqual(original);
      expect(
        (await page.request.get("/images/calculator/" + file)).status(),
      ).toBe(200);
    }
  }
});
