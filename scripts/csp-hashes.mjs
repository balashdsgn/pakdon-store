import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

// Hash the exact inline bytes in the final Next HTML, including the Flight bootstrap.
const app = path.resolve(".next/server/app");
const manifest = {};
for (const file of await readdir(app, {
  recursive: true,
  withFileTypes: true,
})) {
  if (!file.isFile() || !file.name.endsWith(".html")) continue;
  const full = path.join(file.parentPath, file.name);
  const route = path.relative(app, full).split(path.sep).join("/").slice(0, -5);
  const html = await readFile(full, "utf8");
  const hashes = new Set();
  for (const [, attributes, inline] of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,
  )) {
    if (!inline || /\ssrc\s*=/i.test(attributes)) continue;
    hashes.add(
      "'sha256-" + createHash("sha256").update(inline).digest("base64") + "'",
    );
  }
  manifest[route === "index" ? "/" : "/" + route] = [...hashes];
}
if (!manifest["/"]?.length) throw Error("Нет хешей для главной страницы");
const data = JSON.stringify(manifest);
await Promise.all(
  [".next/server", ".next/standalone/.next/server"].map((dir) =>
    writeFile(path.join(dir, "csp-hashes.json"), data),
  ),
);
console.log(
  "CSP: сохранены хеши HTML для " + Object.keys(manifest).length + " маршрутов",
);
