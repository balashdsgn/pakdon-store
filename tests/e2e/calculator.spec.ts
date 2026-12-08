import { expect, test } from "@playwright/test";

test("калькулятор сохраняет масштаб пакета, меняет клапан и передаёт расчёт в корзину", async ({
  page,
  isMobile,
}) => {
  await page.goto("/calculator");
  const calculator = page.locator(".calculator"),
    drawing = calculator.getByRole("img", { name: /Пакет ВПП/ });
  await expect(drawing).toBeVisible();
  const layer = drawing.locator("image").first();
  const original = await layer.boundingBox();
  expect(original).toBeTruthy();
  await calculator.getByRole("spinbutton", { name: "Ширина, см" }).fill("30");
  await calculator.getByRole("spinbutton", { name: "Длина, см" }).fill("40");
  await expect(drawing).toHaveAccessibleName(/Ширина 30 см, длина 40 см/);
  expect(await layer.boundingBox()).toEqual(original);
  const control = calculator.getByRole(isMobile ? "button" : "combobox", {
    name: /^Клеевой клапан/,
  });
  await control.click();
  const option = page.getByRole(isMobile ? "button" : "option", {
    name: "Без клапана",
    exact: true,
  });
  await option.click();
  await expect(drawing.locator('image[href$="/without-flap.webp"]')).toHaveCSS(
    "opacity",
    "1",
  );
  await expect(drawing.locator('image[href$="/with-flap.webp"]')).toHaveCSS(
    "opacity",
    "0",
  );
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
  await expect(line.locator("img").first()).toHaveAttribute(
    "src",
    /without-flap/,
  );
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
