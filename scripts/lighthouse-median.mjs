import { readFile, writeFile } from "node:fs/promises";
const dir = process.env.LH_DIR ?? "docs/quality";
const trials = await Promise.all(
  [1, 2, 3].map(async (n) =>
    JSON.parse(await readFile(dir + "/lighthouse-run-" + n + ".json", "utf8")),
  ),
);
const median = (values) => values.toSorted((a, b) => a - b)[1];
const summary = trials[0].map((row) => {
  const group = trials.map((t) =>
    t.find((r) => r.name === row.name && r.width === row.width),
  );
  if (group.some((r) => !r)) throw Error("Missing Lighthouse result");
  return {
    ...row,
    runs: 3,
    scores: Object.fromEntries(
      Object.keys(row.scores).map((k) => [
        k,
        median(group.map((r) => r.scores[k])),
      ]),
    ),
    lcp: median(group.map((r) => r.lcp)),
    lcpRange: group.map((r) => Math.round(r.lcp)),
    cls: median(group.map((r) => r.cls)),
    tbt: median(group.map((r) => r.tbt)),
    findings: [...new Set(group.flatMap((r) => r.findings))],
  };
});
await writeFile(dir + "/lighthouse.json", JSON.stringify(summary, null, 2));
console.log(
  summary.map((r) => [
    r.width,
    r.name,
    r.scores.performance,
    Math.round(r.lcp),
  ]),
);
