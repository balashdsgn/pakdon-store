import { createHash, randomBytes } from "node:crypto";
import { productDocumentPolicy } from "../../src/lib/security/product-document";
import { describe, expect, it, vi } from "vitest";
import { readJsonBody } from "../../src/lib/security/request-body";
import {
  clientKey,
  limited,
  MemoryRateLimiter,
  perMinute,
} from "../../src/lib/security/rate-limit";
import {
  authorizedSource,
  optimizerSource,
} from "../../src/lib/security/image-access";
import { demoAccess } from "../../src/lib/security/demo";

const url = "http://localhost/api/orders";
const json = (body: string, headers: HeadersInit = {}) =>
  new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });
const status = (result: Awaited<ReturnType<typeof readJsonBody>>) =>
  "error" in result ? result.error.status : 200;

describe("JSON на границе API", () => {
  it("различает тип, формат и допустимый JSON", async () => {
    expect(
      status(await readJsonBody(json("{}", { "content-type": "text/plain" }))),
    ).toBe(415);
    expect(status(await readJsonBody(json("{")))).toBe(400);
    expect(
      await readJsonBody(
        json('{"город":"Ростов"}', {
          "content-type": "application/json; charset=utf-8",
        }),
      ),
    ).toEqual({ data: { город: "Ростов" } });
  });
  it("принимает ровно 32 КиБ и отклоняет больший JSON при любом Content-Length", async () => {
    const exact = JSON.stringify("я".repeat((32768 - 2) / 2));
    expect(status(await readJsonBody(json(exact)))).toBe(200);
    const lengths: Record<string, string>[] = [
      {},
      { "content-length": "2" },
      { "content-length": String(100 * 1024) },
    ];
    for (const headers of lengths)
      expect(status(await readJsonBody(json(exact + " ", headers)))).toBe(413);
  });
  it("останавливает поток при достижении границы и разбирает UTF-8 по частям", async () => {
    const bytes = new TextEncoder().encode('"я"');
    const req = new Request(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: new ReadableStream({
        start(c) {
          c.enqueue(bytes.slice(0, 2));
          c.enqueue(bytes.slice(2));
          c.close();
        },
      }),
      duplex: "half",
    } as RequestInit);
    expect(await readJsonBody(req)).toEqual({ data: "я" });
    const cancel = vi.fn();
    const long = new Request(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: new ReadableStream({
        pull(c) {
          c.enqueue(new Uint8Array(8192));
        },
        cancel,
      }),
      duplex: "half",
    } as RequestInit);
    expect(status(await readJsonBody(long))).toBe(413);
    expect(cancel).toHaveBeenCalledOnce();
  });
});

describe("скользящие квоты", () => {
  it("применяет отдельные квоты на IP и маршрут с точным Retry-After", async () => {
    let now = 100;
    const limiter = new MemoryRateLimiter(() => now);
    for (const [action, amount] of Object.entries(perMinute) as [
      keyof typeof perMinute,
      number,
    ][]) {
      let count = 0;
      const handler = limited(
        action,
        async () => {
          count++;
          return new Response();
        },
        limiter,
      );
      for (let i = 0; i < amount; i++)
        expect((await handler(new Request(url))).status).toBe(200);
      const rejected = await handler(new Request(url));
      expect(rejected.status).toBe(429);
      expect(rejected.headers.get("retry-after")).toBe("60");
      expect(count).toBe(amount);
    }
    now += 59_001;
    expect(await limiter.take("direct", "orders")).toEqual({
      allowed: false,
      retryAfter: 1,
    });
    expect(await limiter.take("192.0.2.21", "orders")).toEqual({
      allowed: true,
    });
    now += 999;
    expect(await limiter.take("direct", "orders")).toEqual({ allowed: true });
  });
  it("освобождает память и учитывает адрес только доверенного последнего прокси", async () => {
    const request = new Request(url, {
      headers: { "x-forwarded-for": "192.0.2.11, 2001:0db8::1" },
    });
    expect(clientKey(request, false)).toBe("direct");
    expect(clientKey(request, true)).toBe("[2001:db8::1]");
    expect(
      clientKey(
        new Request(url, { headers: { "x-forwarded-for": "example.org" } }),
        true,
      ),
    ).toBe("direct");
    let now = 0;
    const limiter = new MemoryRateLimiter(() => now, 1);
    expect((await limiter.take("a", "promo")).allowed).toBe(true);
    expect((await limiter.take("b", "promo")).allowed).toBe(false);
    now = 60_000;
    expect((await limiter.take("b", "promo")).allowed).toBe(true);
  });
});

describe("доступ к демо", () => {
  const local = {
    demo: true,
    production: true,
    localPreview: true,
    site: "http://127.0.0.1:3000",
  };
  it("закрывает публичный production без секрета и проверяет отдельный локальный режим", () => {
    expect(
      demoAccess(null, { ...local, site: "https://demo.example.org" }),
    ).toBe("unconfigured");
    expect(demoAccess(null, { ...local, localPreview: false })).toBe(
      "unconfigured",
    );
    expect(demoAccess(null, local)).toBe("allow");
    expect(demoAccess(null, { ...local, demo: false })).toBe("allow");
  });
  it("принимает только предъявленные корректные реквизиты", () => {
    const credentials = "preview:" + randomBytes(18).toString("base64");
    const settings = { ...local, credentials };
    expect(demoAccess(null, settings)).toBe("challenge");
    expect(demoAccess("Basic invalid", settings)).toBe("challenge");
    expect(
      demoAccess(
        "Basic " + Buffer.from(credentials).toString("base64"),
        settings,
      ),
    ).toBe("allow");
    expect(demoAccess(null, { ...local, credentials: "incomplete" })).toBe(
      "unconfigured",
    );
  });
});

it("оптимизатор получает доступ ровно к выбранному локальному оригиналу", () => {
  const credential = randomBytes(32).toString("base64");
  const url = new URL("/_next/image", "http://localhost");
  url.searchParams.set("url", "/images/banners/finance.webp");
  const rewrite = optimizerSource(url, credential)!;
  const source = new URL(rewrite.searchParams.get("url")!, url);
  expect(authorizedSource(source, credential)).toBe(true);
  expect(authorizedSource(rewrite, credential)).toBe(true);
  expect(optimizerSource(rewrite, credential)).toBeUndefined();
  source.pathname = "/images/banners/discount.webp";
  expect(authorizedSource(source, credential)).toBe(false);
  expect(authorizedSource(url, credential)).toBe(false);
  url.searchParams.set("url", "/cart");
  expect(optimizerSource(url, credential)).toBeUndefined();
});

describe("CSP регенерированной карточки", () => {
  const policy = "default-src 'self'; script-src 'self'; style-src 'self'";
  const hash = (content: string) =>
    "'sha256-" + createHash("sha256").update(content).digest("base64") + "'";
  it("добавляет разрешения для изменённых данных товара и сериализации Next", () => {
    const data = '{"@context":"https://schema.org","name":"Новая цена"}';
    const record = 'self.__next_f.push([1,"Обновлённые данные"])';
    const response = productDocumentPolicy(
      '<script type="application/ld+json">' +
        data +
        "</script><script>" +
        record +
        "</script>",
      policy,
    );
    expect(response).toContain(hash(data));
    expect(response).toContain(hash(record));
    expect(response).not.toContain("'unsafe-inline'");
  });
  it("сохраняет политику для обычного скрипта и неподходящего формата данных", () => {
    expect(
      productDocumentPolicy(
        '<script>window.showPreview()</script><script>self.__next_f.push(["wrong",{}])</script>',
        policy,
      ),
    ).toBe(policy);
  });
});
