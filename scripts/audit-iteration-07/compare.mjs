import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const root = process.env.AUDIT_DIR || "docs/review/iteration-07";
const before = join(root, "before/screens");
const after = join(root, "after/screens");
const refs = JSON.parse(await readFile(join(before, "manifest.json"), "utf8"));
const current = JSON.parse(
  await readFile(join(after, "manifest.json"), "utf8"),
);
if (refs.length !== current.length || !refs.length)
  throw Error("The manifests contain different numbers of screenshots");
const out = join(root, "comparison");
await mkdir(out, { recursive: true });
const rows = [];
for (const ref of refs) {
  const match = current.find((row) => row.id === ref.id && row.w === ref.w);
  if (!match) throw Error("Missing screenshot: " + ref.file);
  const a = await sharp(join(before, ref.file))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const b = await sharp(join(after, match.file))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (
    a.info.width !== b.info.width ||
    a.info.channels !== 3 ||
    b.info.channels !== 3
  )
    throw Error(ref.file);
  const w = a.info.width,
    height = Math.min(a.info.height, b.info.height);
  let changed = 0,
    topChanged = 0;
  const bins = new Map(),
    diff = Buffer.alloc(w * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < w; x++) {
      const i = 3 * (y * w + x);
      const d = Math.max(
        ...[0, 1, 2].map((n) => Math.abs(a.data[i + n] - b.data[i + n])),
      );
      if (d > 24) {
        changed++;
        if (y < ref.h) topChanged++;
        const band = Math.floor(y / 240);
        bins.set(band, (bins.get(band) ?? 0) + 1);
        diff[i] = 192;
        diff[i + 1] = 24;
        diff[i + 2] = 72;
      } else {
        const gray =
          190 +
          Math.round((0.22 * (a.data[i] + a.data[i + 1] + a.data[i + 2])) / 3);
        diff[i] = gray;
        diff[i + 1] = gray;
        diff[i + 2] = gray;
      }
    }
  }
  const sorted = [...bins].sort((a, b) => b[1] - a[1]);
  const top = Math.min(
    Math.max(0, (sorted[0]?.[0] ?? 0) * 240 - 120),
    Math.max(0, height - ref.h),
  );
  const viewHeight = Math.min(height, ref.h);
  const clip = { left: 0, top, width: w, height: viewHeight };
  const width = Math.min(w, 480),
    sources = [
      await sharp(join(before, ref.file))
        .extract(clip)
        .resize({ width })
        .png()
        .toBuffer(),
      await sharp(join(after, match.file))
        .extract(clip)
        .resize({ width })
        .png()
        .toBuffer(),
      await sharp(diff, { raw: { width: w, height, channels: 3 } })
        .extract(clip)
        .resize({ width })
        .png()
        .toBuffer(),
    ];
  const tileHeight = (await sharp(sources[0]).metadata()).height;
  const comparison = ref.id + "-" + ref.w + ".webp";
  await sharp({
    create: {
      width: 3 * width + 6,
      height: tileHeight,
      channels: 3,
      background: "white",
    },
  })
    .composite(
      sources.map((input, i) => ({ input, left: i * (width + 3), top: 0 })),
    )
    .webp({ quality: 82 })
    .toFile(join(out, comparison));
  rows.push({
    id: ref.id,
    width: w,
    beforeHeight: a.info.height,
    afterHeight: b.info.height,
    changedPercent: +((100 * changed) / (w * height)).toFixed(3),
    firstScreenPercent: +(
      (100 * topChanged) /
      (w * Math.min(ref.h, height))
    ).toFixed(3),
    cropTop: top,
    comparison,
  });
}
await writeFile(join(out, "scores.json"), JSON.stringify(rows, null, 2) + "\n");
