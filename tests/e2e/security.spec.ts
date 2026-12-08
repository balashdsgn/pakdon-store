import { test, expect } from "./checkout-test";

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
  await expect(
    page.getByText("Демо-версия: заказ не будет передан в работу."),
  ).toBeVisible();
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
