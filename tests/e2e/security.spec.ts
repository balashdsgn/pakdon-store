import { test, expect } from "./checkout-test";
import { createHash } from "node:crypto";
import { load } from "cheerio";

for (const [kind, path, staticDocument] of [
  ["отсутствующая страница", "/nesuschestvuyuschaya-stranitsa", true],
  ["отсутствующий товар", "/product/несуществующий", false],
] as const) {
  test(`404: ${kind} гидрируется и открывает меню`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    const header = response!.headers()["content-security-policy"]!;
    const scripts = header
      .split(";")
      .find((value) => value.trim().startsWith("script-src "))!;
    expect(scripts).not.toContain("'unsafe-inline'");
    const document = load(await response!.text());
    // Development builds render error documents on demand. Production emits
    // a reusable 404 document only for URLs with no primary route.
    if (staticDocument && !scripts.includes("'unsafe-eval'")) {
      expect(scripts).not.toContain("'nonce-");
      expect(scripts).not.toContain("'strict-dynamic'");
      const hashes = document("script:not([src])")
        .toArray()
        .map((element) => document(element).text())
        .filter(Boolean)
        .map(
          (code) =>
            "'sha256-" +
            createHash("sha256").update(code).digest("base64") +
            "'",
        );
      expect(hashes.length).toBeGreaterThan(0);
      expect(new Set(scripts.match(/'sha256-[^']+'/g))).toEqual(
        new Set(hashes),
      );
    } else if (!staticDocument) {
      const nonce = document("script[src][nonce]").first().attr("nonce");
      expect(nonce).toBeTruthy();
      expect(scripts).toContain(`'nonce-${nonce}'`);
      expect(scripts).toContain("'strict-dynamic'");
    }
    await expect(
      page.getByRole("heading", { name: "Такой страницы нет" }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute(
      "data-shop-ready",
      "true",
    );
    await page.getByRole("button", { name: "Открыть меню" }).click();
    await expect(page.getByRole("dialog", { name: "Меню" })).toBeVisible();
    await page.getByRole("button", { name: "Закрыть меню" }).click();
    await expect(page.getByRole("dialog", { name: "Меню" })).toBeHidden();
  });
}

test("обычная динамическая страница получает отдельный nonce на каждый запрос", async ({
  request,
}) => {
  const nonces: string[] = [];
  for (let i = 0; i < 2; i++) {
    const response = await request.get("/search?q=пакет");
    expect(response.status()).toBe(200);
    const html = load(await response.text());
    const nonce = html("script[src][nonce]").first().attr("nonce");
    expect(nonce).toBeTruthy();
    expect(response.headers()["content-security-policy"]).toContain(
      `'nonce-${nonce}'`,
    );
    nonces.push(nonce!);
  }
  expect(new Set(nonces).size).toBe(2);
});

test("демо показывает предупреждение и отдаёт заголовки для страниц, JSON и изображений", async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (/content.security.policy/i.test(message.text()))
      errors.push(message.text());
  });
  const reply = await page.goto("/cart");
  const csp = reply?.headers()["content-security-policy"] ?? "";
  const scripts = csp
    .split("; ")
    .find((directive) => directive.startsWith("script-src"));
  expect(scripts).toBeTruthy();
  expect(scripts).not.toContain("'unsafe-inline'");
  expect(scripts).toMatch(/'(?:nonce-|sha256-)/);
  expect(
    csp.split("; ").find((d) => d.startsWith("connect-src")),
  ).not.toContain("*.");
  // The demo notice lives on the order confirmation, not over the form.
  await expect(page.getByText(/Демо-версия:\sзаказ/)).toHaveCount(0);
  expect(reply?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  for (const url of [
    "/robots.txt",
    "/api/factories",
    "/images/banners/finance.webp",
  ]) {
    const res = await request.get(url);
    expect(res.ok()).toBe(true);
    expect(res.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  }
  await expect(
    page.getByRole("heading", { name: "В корзине пока пусто" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("локальный BFF ограничивает JSON и прекращает обработку после пятого обращения", async ({
  request,
  baseURL,
}) => {
  test.skip(
    !baseURL ||
      !["localhost", "127.0.0.1", "[::1]"].includes(new URL(baseURL).hostname),
  );
  const tooLarge = await request.post("/api/orders", {
    data: { example: "x".repeat(100 * 1024) },
  });
  expect(tooLarge.status()).toBe(413);
  const unsupported = await request.post("/api/orders", {
    data: "{}",
    headers: { "content-type": "text/plain" },
  });
  expect(unsupported.status()).toBe(415);
  for (let i = 0; i < 3; i++)
    expect((await request.post("/api/orders", { data: {} })).status()).toBe(
      422,
    );
  const last = await request.post("/api/orders", { data: {} });
  expect(last.status()).toBe(429);
  expect(Number(last.headers()["retry-after"])).toBeGreaterThan(0);
});
