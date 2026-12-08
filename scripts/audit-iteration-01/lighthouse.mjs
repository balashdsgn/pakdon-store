import { createServer } from "node:net";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  base,
  chromium,
  fixture,
  out,
  phase,
  pkg,
  saveJson,
  seed,
  sharp,
} from "./runtime.mjs";
const { default: lighthouse } = await import(
  pathToFileURL(pkg("lighthouse")).href
);
const formFactor = process.env.AUDIT_LH_FORM_FACTOR ?? "mobile";
if (!["mobile", "desktop"].includes(formFactor))
  throw Error("AUDIT_LH_FORM_FACTOR принимает mobile или desktop");
const mobile = formFactor === "mobile";
const { default: desktopConfig } = await import(
  pathToFileURL(pkg("lighthouse/core/config/desktop-config.js")).href
);
const config = {
  extends: "lighthouse:default",
  settings: {
    ...(mobile ? {} : desktopConfig.settings),
    formFactor,
    throttlingMethod: "simulate",
    screenEmulation: {
      mobile,
      width: mobile ? 375 : 1440,
      height: mobile ? 812 : 900,
      deviceScaleFactor: mobile ? 1.75 : 1,
      disabled: false,
    },
  },
};
const paths = [
  ["home", "/"],
  ["category", "/catalog/paket-vpp"],
  ["product", "/product/paket-vpp"],
  ["cart", "/cart"],
];
const folder = join(out, phase, mobile ? "lighthouse" : "lighthouse-desktop");
await mkdir(folder, { recursive: true });
const rounds = Number(process.env.AUDIT_ROUNDS ?? 3);
const choose = process.env.AUDIT_LH_PAGES?.split(",");
const runs = [];
const freePort = () =>
  new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
function median(values) {
  const v = values.toSorted((a, b) => a - b);
  return v[Math.floor(v.length / 2)];
}
for (let round = 1; round <= rounds; round++)
  for (const [id, path] of paths.filter(
    ([name]) => !choose || choose.includes(name),
  )) {
    const profile = await mkdtemp(join(tmpdir(), "pakdon-lh-it1-"));
    let ctx;
    let poll;
    try {
      const port = await freePort();
      ctx = await chromium.launchPersistentContext(profile, {
        headless: true,
        args: ["--remote-debugging-port=" + port, "--disable-dev-shm-usage"],
      });
      const pg = ctx.pages()[0] ?? (await ctx.newPage());
      await pg.goto(base + "/robots.txt");
      if (id === "cart") await seed(pg, fixture);
      let rows = 0;
      let checking = false;
      async function readRows() {
        if (checking || id !== "cart" || rows === fixture.length) return;
        checking = true;
        try {
          for (const target of ctx.pages().filter((p) => {
            try {
              return new URL(p.url()).pathname === "/cart";
            } catch {
              return false;
            }
          })) {
            const n = await target
              .locator(".ck-line")
              .count()
              .catch(() => 0);
            rows = Math.max(n, rows);
          }
        } finally {
          checking = false;
        }
      }
      if (id === "cart")
        poll = setInterval(() => {
          void readRows();
        }, 150);
      const result = await lighthouse(
        base + path,
        {
          port,
          output: "json",
          logLevel: "error",
          disableStorageReset: true,
          onlyCategories: [
            "performance",
            "accessibility",
            "best-practices",
            "seo",
          ],
          maxWaitForLoad: 35000,
        },
        config,
      );
      const report = result?.lhr;
      if (!report || report.runtimeError)
        throw Error(
          report?.runtimeError?.message ?? "Lighthouse не вернул результат",
        );
      await readRows();
      const screenshot = report.audits["final-screenshot"]?.details?.data;
      if (screenshot?.includes(","))
        await sharp(Buffer.from(screenshot.split(",")[1], "base64"))
          .webp({ quality: 79 })
          .toFile(join(folder, id + "-" + round + ".webp"));
      const row = {
        id,
        path,
        round,
        formFactor,
        width: config.settings.screenEmulation.width,
        rows: id === "cart" ? rows : null,
        version: report.lighthouseVersion,
        scores: Object.fromEntries(
          Object.entries(report.categories).map(([k, v]) => [
            k,
            Math.round(v.score * 100),
          ]),
        ),
        lcp: report.audits["largest-contentful-paint"].numericValue,
        cls: report.audits["cumulative-layout-shift"].numericValue,
        tbt: report.audits["total-blocking-time"].numericValue,
        throttling: report.configSettings.throttling,
        warnings: report.runWarnings,
        findings: Object.values(report.audits)
          .filter(
            (a) =>
              typeof a.score === "number" &&
              a.score < 0.9 &&
              a.scoreDisplayMode !== "informative",
          )
          .map((a) => a.id),
      };
      if (id === "cart" && rows !== fixture.length)
        row.error = "В окне Lighthouse не подтверждены три позиции корзины";
      runs.push(row);
      console.log(round, id, row.scores, "позиции", row.rows);
    } catch (error) {
      runs.push({ id, path, round, error: String(error) });
      console.log(round, id, String(error));
    } finally {
      clearInterval(poll);
      if (ctx) await ctx.close();
      await rm(profile, { recursive: true, force: true });
    }
  }
const suffix = choose ? "-" + choose.join("-") : "";
await saveJson(join(folder, "runs" + suffix + ".json"), runs);
const summaries = paths
  .filter(([id]) => !choose || choose.includes(id))
  .map(([id, path]) => {
    const group = runs.filter((r) => r.id === id && !r.error);
    if (group.length !== rounds)
      return {
        id,
        path,
        validRuns: group.length,
        error: "Не все повторы подтверждены",
      };
    return {
      id,
      path,
      validRuns: group.length,
      scores: Object.fromEntries(
        Object.keys(group[0].scores).map((k) => [
          k,
          median(group.map((r) => r.scores[k])),
        ]),
      ),
      lcp: median(group.map((r) => r.lcp)),
      cls: median(group.map((r) => r.cls)),
      tbt: median(group.map((r) => r.tbt)),
    };
  });
await saveJson(join(folder, "median" + suffix + ".json"), summaries);
if (runs.some((r) => r.error)) process.exitCode = 1;
