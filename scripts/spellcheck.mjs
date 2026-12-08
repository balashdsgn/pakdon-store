import ts from "typescript";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
const words = [];
async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) {
      await walk(f);
      continue;
    }
    if (!/\.(tsx?|mdx|json)$/.test(f)) continue;
    const src = await readFile(f, "utf8");
    if (f.endsWith(".mdx")) words.push(src);
    else if (f.endsWith(".json")) {
      const visit = (v) => {
        if (typeof v === "string" && /[а-яё]/i.test(v)) words.push(v);
        else if (v && typeof v === "object") Object.values(v).forEach(visit);
      };
      visit(JSON.parse(src));
    } else {
      const ast = ts.createSourceFile(
        f,
        src,
        ts.ScriptTarget.Latest,
        true,
        f.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      );
      const visit = (n) => {
        if (
          ts.isJsxText(n) ||
          ts.isStringLiteralLike(n) ||
          n.kind === ts.SyntaxKind.TemplateHead ||
          n.kind === ts.SyntaxKind.TemplateMiddle ||
          n.kind === ts.SyntaxKind.TemplateTail
        ) {
          if (/[а-яё]/i.test(n.text)) words.push(n.text);
        }
        ts.forEachChild(n, visit);
      };
      visit(ast);
    }
  }
}
await walk("src");
const tokens = new Set(words.flatMap((s) => s.match(/[А-Яа-яЁё]+/g) ?? []));
const r = spawnSync(
  process.execPath,
  [
    "node_modules/cspell/bin.mjs",
    "lint",
    "--config",
    path.resolve("cspell.json"),
    "--no-progress",
    "stdin://ui.txt",
  ],
  { encoding: "utf8", input: [...tokens].sort().join("\n") },
);
process.stdout.write(r.stdout + r.stderr);
if (!r.status) console.log(tokens.size + " русских слов проверено");
process.exitCode = r.status ?? 1;
