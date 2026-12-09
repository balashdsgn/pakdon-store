import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
const [before, after, out] = process.argv.slice(2);
if (!out) throw Error("Usage: node full-matrix.mjs BEFORE AFTER OUTPUT.json");
const read = async (dir, filename) =>
  JSON.parse(await readFile(join(dir, filename), "utf8"));
const [refs, candidates, beforeErrors, afterErrors] = await Promise.all([
  read(before, "manifest.json"),
  read(after, "manifest.json"),
  read(before, "checks.json"),
  read(after, "checks.json"),
]);
const rows = [];
const missing = [],
  seen = new Set();
const key = (r) => r.w + "@" + r.id;
for (const ref of refs) {
  const match = candidates.find((r) => key(r) === key(ref));
  if (!match) {
    missing.push({ id: key(ref), from: "after" });
    continue;
  }
  seen.add(key(ref));
  const images = await Promise.all(
    [
      [before, ref],
      [after, match],
    ].map(async ([dir, row]) => {
      const f = join(dir, row.file);
      const meta = await sharp(f).metadata();
      const image = await sharp(f)
        .removeAlpha()
        .resize({ width: 192 })
        .raw()
        .toBuffer({ resolveWithObject: true });
      return { image, height: meta.height };
    }),
  );
  const [a, b] = images;
  const pixels = 192 * Math.min(a.image.info.height, b.image.info.height);
  let changed = 0;
  for (let i = 0; i < pixels * 3; i += 3) {
    if (
      Math.max(
        Math.abs(a.image.data[i] - b.image.data[i]),
        Math.abs(a.image.data[i + 1] - b.image.data[i + 1]),
        Math.abs(a.image.data[i + 2] - b.image.data[i + 2]),
      ) > 24
    )
      changed++;
  }
  rows.push({
    id: ref.id,
    width: ref.w,
    beforeHeight: a.height,
    afterHeight: b.height,
    changedPercent: +((100 * changed) / pixels).toFixed(2),
  });
}
for (const row of candidates)
  if (!seen.has(key(row))) missing.push({ id: key(row), from: "before" });
await writeFile(
  out,
  JSON.stringify(
    {
      beforeCount: refs.length,
      afterCount: candidates.length,
      beforeErrors,
      afterErrors,
      missing,
      rows,
    },
    null,
    2,
  ) + "\n",
);
