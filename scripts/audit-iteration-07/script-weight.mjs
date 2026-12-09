import { readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
const [input, out] = process.argv.slice(2);
const base = new URL(process.env.BASE);
const result = [];
const files = new Map();
for (const row of JSON.parse(await readFile(input, "utf8"))) {
  if (!["/", "/catalog/paket-vpp", "/product/paket-vpp"].includes(row.route))
    continue;
  const scripts = row.initial.scripts;
  for (const entry of scripts) {
    if (files.has(entry.url)) continue;
    const url = new URL(entry.url, base);
    if (url.origin !== base.origin) throw Error("External JS: " + url.origin);
    const response = await fetch(url, {
      headers: { "accept-encoding": "identity" },
    });
    if (!response.ok) throw Error(url.pathname + " HTTP " + response.status);
    const buffer = Buffer.from(await response.arrayBuffer());
    files.set(entry.url, {
      url: entry.url,
      gzip: gzipSync(buffer, { level: 6 }).byteLength,
      raw: buffer.byteLength,
    });
  }
  const weights = scripts.map(({ url, bytes, encoding }) => ({
    ...files.get(url),
    wire: bytes,
    encoding,
  }));
  result.push({
    route: row.route,
    gzip: weights.reduce((sum, s) => sum + s.gzip, 0),
    scripts: weights,
  });
}
await writeFile(out, JSON.stringify(result, null, 2) + "\n");
