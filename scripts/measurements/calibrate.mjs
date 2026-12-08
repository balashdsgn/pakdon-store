/** Rebuild the 716px SVG guides against the 2f0bad0 exported reference images. */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
const artRoot = "public/images/catalog";
const guides = JSON.parse(
  await readFile("scripts/measurements/figma-guides.json", "utf8"),
);
const base = "2f0bad0";
const out = process.argv.includes("--masks")
  ? process.argv[process.argv.indexOf("--masks") + 1]
  : undefined;
if (out) await mkdir(out, { recursive: true });
const point = (n) => Math.round(n * 10) / 10;
const px = (value) => point(2 * value);
const hash = (buf) => createHash("sha256").update(buf).digest("hex");
async function difference(art) {
  const clean = await readFile(`${artRoot}/${art}.webp`);
  const reference = execFileSync("git", [
    "show",
    `${base}:${artRoot}/${art}-measured.webp`,
  ]);
  const raw = async (file) =>
    sharp(file).removeAlpha().toColourspace("srgb").raw().toBuffer();
  const [a, b] = await Promise.all([raw(clean), raw(reference)]);
  const mask = Buffer.alloc(716 * 716);
  let left = 716,
    top = 716,
    right = -1,
    bottom = -1,
    count = 0;
  for (let i = 0; i < mask.length; i++) {
    const offset = i * 3;
    const changed =
      Math.max(
        ...[0, 1, 2].map((c) => Math.abs(a[offset + c] - b[offset + c])),
      ) > 38;
    // The Figma strokes and glyphs are navy #23376c. Ignore its cyan background and photo texture.
    const ink =
      Math.abs(b[offset] - 35) < 44 &&
      Math.abs(b[offset + 1] - 55) < 44 &&
      Math.abs(b[offset + 2] - 108) < 55 &&
      b[offset + 2] - b[offset] > 26;
    if (!changed || !ink) continue;
    const x = i % 716,
      y = Math.floor(i / 716);
    mask[i] = 255;
    count++;
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  if (out)
    await sharp(mask, { raw: { width: 716, height: 716, channels: 1 } })
      .png()
      .toFile(path.join(out, `${art}.png`));
  return {
    mask,
    evidence: {
      referenceSha256: hash(reference),
      cleanSha256: hash(clean),
      inkPixels: count,
      inkBounds: [left, top, right, bottom],
    },
  };
}
function rail(d, mask, art) {
  const [ax, ay] = d.from,
    [bx, by] = d.to,
    dx = bx - ax,
    dy = by - ay,
    length = Math.hypot(dx, dy),
    nx = -dy / length,
    ny = dx / length;
  const start = [2 * (ax + nx * d.offset), 2 * (ay + ny * d.offset)],
    end = [2 * (bx + nx * d.offset), 2 * (by + ny * d.offset)];
  let shift = 0,
    score = 0;
  // Fit the guide to the ink on both ends, excluding the gap underneath the variable label.
  for (const candidate of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6]) {
    let hits = 0;
    for (let i = 5; i <= 95; i++) {
      if (i > 26 && i < 74) continue;
      const x = Math.round(start[0] + (2 * dx * i) / 100 + nx * candidate),
        y = Math.round(start[1] + (2 * dy * i) / 100 + ny * candidate);
      if (mask?.[y * 716 + x]) hits++;
    }
    if (hits > score) {
      score = hits;
      shift = candidate;
    }
  }
  const x1 = point(start[0] + nx * shift),
    y1 = point(start[1] + ny * shift),
    x2 = point(end[0] + nx * shift),
    y2 = point(end[1] + ny * shift);
  const below = art === "tape-clear" && d.axis === "width";
  return {
    line: {
      axis: d.axis,
      kind: "dimension",
      x1,
      y1,
      x2,
      y2,
      label: {
        x: point((x1 + x2) / 2 + (below ? nx * 26 : 0)),
        y: point((y1 + y2) / 2 + (below ? ny * 26 : 0)),
        rotate: point((Math.atan2(dy, dx) * 180) / Math.PI),
        anchor: "middle",
        size: below ? 25 : 27,
      },
      ...(below ? { labelOutside: true } : {}),
    },
    check: { axis: d.axis, normalShift: shift, inkHits: score, samples: 44 },
  };
}
const schemas = {},
  report = {};
for (const [art, g] of Object.entries(guides)) {
  const ref = g.frame ? await difference(art) : undefined;
  const rails = g.dims.map((d) => rail(d, ref?.mask, art));
  const lines = rails.map((r) => r.line);
  if (g.wind) {
    const [x, y] = g.wind,
      start = Math.max(16, Math.min(49, x - 81)),
      sy = y - 20;
    lines.push({
      axis: "winding",
      kind: "leader",
      x1: px(start),
      y1: px(sy),
      x2: px(x),
      y2: px(y),
      elbowX: px(x - 19),
      label: {
        x: px(start + 2),
        y: px(sy - 27),
        rotate: 0,
        anchor: "start",
        size: 34,
      },
      caption: "намотка",
    });
  }
  if (g.print) {
    const [x, y] = g.print;
    lines.push({
      axis: "thickness",
      kind: "stamp",
      x1: px(x),
      y1: px(y),
      x2: px(x),
      y2: px(y),
      label: { x: px(x), y: px(y - 3), rotate: 12, anchor: "middle", size: 41 },
      caption: "толщина плёнки",
    });
  }
  if (g.note) {
    lines.push({
      axis: g.note,
      kind: "note",
      x1: 385,
      y1: 157,
      x2: 385,
      y2: 157,
      label: { x: 385, y: 153, rotate: 0, anchor: "middle", size: 25 },
      caption: g.note === "mass" ? "масса рулона" : "толщина ленты",
    });
  }
  if (g.adhesive) {
    lines[0].annotation = {
      text: "Клеевой слой",
      x: px(g.adhesive[0]),
      y: px(g.adhesive[1]),
      rotate: 8.7,
      size: 17,
    };
  }
  if (g.area) {
    lines[0].annotation = {
      source: "areaM2",
      x: 343,
      y: 429,
      rotate: 12,
      size: 25,
    };
  }
  schemas[art] = lines;
  report[art] = {
    figmaFrame: g.frame ?? null,
    ...(ref?.evidence ?? {
      reason:
        "В исходном коммите есть только чистая плитка. Ось проведена по верхним краям ленты, выноска указывает на намотку.",
    }),
    rails: rails.map((r) => r.check),
  };
}
await writeFile(
  "src/data/mock/measure-schemas.json",
  JSON.stringify(schemas, null, 2) + "\n",
);
await writeFile(
  "tests/fixtures/measure-calibration.json",
  JSON.stringify({ referenceCommit: base, canvas: 716, art: report }, null, 2) +
    "\n",
);
