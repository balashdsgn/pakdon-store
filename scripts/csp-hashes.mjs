import { createHash, randomBytes } from "node:crypto";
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
const [appPaths, routes, prerender] = await Promise.all(
  [
    "app-path-routes-manifest.json",
    "routes-manifest.json",
    "prerender-manifest.json",
  ].map(async (name) =>
    JSON.parse(await readFile(path.resolve(".next", name), "utf8")),
  ),
);
// Only documents Next actually prerendered have build-time hashes. Other pages
// (including the home page and error page with an HTTP catalog) use per-request nonces.
for (const [pathname, route] of Object.entries(prerender.routes)) {
  if (route.routeType === "page" && !manifest[pathname]?.length)
    throw Error("Нет хешей HTML для " + pathname);
}
// A catch-all in a parallel slot (@sheet) also appears in the router manifest.
// Only a primary page can provide the document for a direct navigation.
const documentPages = new Set(
  Object.entries(appPaths)
    .filter(([entry]) => entry.endsWith("/page") && !entry.includes("/@"))
    .map(([, page]) => page),
);
const runtimePatterns = [...routes.staticRoutes, ...routes.dynamicRoutes]
  .filter(
    ({ page }) => documentPages.has(page) && !Object.hasOwn(manifest, page),
  )
  .map(({ regex }) => regex);
const data = JSON.stringify({
  pages: manifest,
  runtimePatterns,
  renderKey: randomBytes(32).toString("hex"),
});
await Promise.all(
  [".next/server", ".next/standalone/.next/server"].map((dir) =>
    writeFile(path.join(dir, "csp-hashes.json"), data),
  ),
);
console.log(
  "CSP: сохранены хеши HTML для " + Object.keys(manifest).length + " маршрутов",
);
