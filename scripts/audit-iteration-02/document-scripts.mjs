import { gzipSync } from "node:zlib";
import { join } from "node:path";
import { base, out, phase, saveJson } from "../audit-iteration-01/runtime.mjs";

const pages = {};
for (const path of [
  "/",
  "/catalog/paket-vpp",
  "/product/paket-vpp",
  "/cart",
  "/articles",
  "/calculator",
  "/wholesale",
]) {
  const page = await fetch(base + path);
  if (!page.ok) throw Error(path + " HTTP " + page.status);
  const html = await page.text();
  const scripts = new Set();
  for (const match of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) {
    const url = new URL(match[1], base);
    if (url.origin === base && url.pathname.startsWith("/_next/static/"))
      scripts.add(url.pathname);
  }
  const bytes = await Promise.all(
    [...scripts].map(async (name) => {
      const resource = await fetch(base + name);
      if (!resource.ok) throw Error("HTTP " + resource.status + " " + name);
      return Buffer.from(await resource.arrayBuffer());
    }),
  );
  pages[path] = {
    scripts: bytes.length,
    rawBytes: bytes.reduce((n, buffer) => n + buffer.length, 0),
    gzip9Bytes: bytes.reduce(
      (n, buffer) => n + gzipSync(buffer, { level: 9 }).length,
      0,
    ),
  };
}
await saveJson(join(out, phase, "document-scripts.json"), {
  origin: base,
  method:
    "Внешние script[src] локального исходного HTML. Gzip рассчитан в лаборатории; динамические запросы после гидрации сюда не входят.",
  pages,
});
