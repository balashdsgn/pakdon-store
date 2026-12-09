import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import lighthouse from "lighthouse";
import { mkdir, mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { makeFixture, seed } from "./qa-fixture.mjs";
import { checkStyles } from "./quality-css.mjs";
const mobilePerformance = process.argv[2] === "performance-mobile";
if (!mobilePerformance) {
  await checkStyles();
  if (process.argv[2] === "css") process.exit(0);
  execFileSync("pnpm", ["audit", "--prod", "--audit-level=high"], {
    stdio: "inherit",
  });
  if (process.argv[2] === "security") process.exit(0);
}
const base = process.env.TEST_URL ?? "http://127.0.0.1:4369",
  dir = process.env.LH_DIR ?? "docs/quality";
await mkdir(dir, { recursive: true });
const line = await makeFixture();
const tasks = [
  ["home", "/"],
  ["category", "/catalog/paket-vpp"],
  ["product", "/product/paket-vpp"],
  mobilePerformance ? ["catalog", "/catalog"] : ["cart", "/cart"],
];
const axe = [],
  lh = [];
const mode = process.argv[2] ?? "all";
if (!mobilePerformance && mode !== "lighthouse") {
  const browser = await chromium.launch();
  try {
    for (const width of [375, 1440]) {
      const ctx = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      const pg = await ctx.newPage();
      await pg.goto(base + "/robots.txt");
      await seed(pg, line);
      for (const [name, url] of [
        ...tasks,
        ["articles", "/articles"],
        ["wholesale", "/wholesale"],
        ["calculator", "/calculator"],
        ["search", "/search?q=ыыыыыррр"],
      ]) {
        await pg.goto(base + url, { waitUntil: "networkidle" });
        if (name === "cart") await pg.locator(".ck-line").first().waitFor();
        const result = await new AxeBuilder({ page: pg })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        axe.push({
          name,
          width,
          violations: result.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            count: v.nodes.length,
            examples: v.nodes.slice(0, 4).map((n) => n.target),
          })),
        });
        console.log(
          "axe",
          name,
          width,
          axe
            .at(-1)
            .violations.map((v) => v.id)
            .join(","),
        );
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  await writeFile(dir + "/axe.json", JSON.stringify(axe, null, 2));
}
if (mode !== "axe") {
  for (const mobile of mobilePerformance ? [true] : [true, false]) {
    const width = mobile ? 375 : 1440;
    for (const [name, url] of tasks) {
      const profile = await mkdtemp(path.join(tmpdir(), "pad-lh-"));
      const port = process.env.LH_PORT ? Number(process.env.LH_PORT) : 4394;
      const ctx = await chromium.launchPersistentContext(profile, {
        headless: true,
        args: ["--remote-debugging-port=" + port, "--disable-dev-shm-usage"],
      });
      try {
        const pg = ctx.pages()[0] ?? (await ctx.newPage());
        if (!mobilePerformance) {
          await pg.goto(base + "/robots.txt");
          await seed(pg, line);
        }
        const flags = {
          port,
          output: "json",
          logLevel: "error",
          disableStorageReset: !mobilePerformance,
          onlyCategories: mobilePerformance
            ? ["performance"]
            : ["performance", "accessibility", "best-practices", "seo"],
          maxWaitForLoad: 35000,
        };
        const resp = await lighthouse(base + url, flags, {
          extends: "lighthouse:default",
          settings: mobile
            ? {
                screenEmulation: {
                  mobile: true,
                  width,
                  height: 812,
                  deviceScaleFactor: 1.75,
                  disabled: false,
                },
              }
            : {
                formFactor: "desktop",
                screenEmulation: {
                  mobile: false,
                  width,
                  height: 900,
                  deviceScaleFactor: 1,
                  disabled: false,
                },
                throttling: {
                  rttMs: 40,
                  throughputKbps: 10240,
                  cpuSlowdownMultiplier: 1,
                },
              },
        });
        if (!resp || resp.lhr.runtimeError)
          throw Error(resp?.lhr.runtimeError?.message ?? "Lighthouse failed");
        const report = resp.lhr;
        const row = {
          name,
          width,
          ...(mobilePerformance && {
            url,
            lighthouseVersion: report.lighthouseVersion,
            warnings: report.runWarnings,
          }),
          scores: Object.fromEntries(
            Object.entries(report.categories).map(([k, v]) => [
              k,
              Math.round(v.score * 100),
            ]),
          ),
          lcp: report.audits["largest-contentful-paint"].numericValue,
          cls: report.audits["cumulative-layout-shift"].numericValue,
          tbt: report.audits["total-blocking-time"].numericValue,
          findings: Object.values(report.audits)
            .filter(
              (a) =>
                typeof a.score === "number" &&
                a.score < 0.9 &&
                !a.scoreDisplayMode?.includes("informative"),
            )
            .map((a) => a.id),
        };
        lh.push(row);
        await writeFile(
          dir +
            (process.env.LH_ROUND
              ? "/lighthouse-run-" + Number(process.env.LH_ROUND)
              : "/lighthouse") +
            ".json",
          JSON.stringify(lh, null, 2),
        );
        console.log("LH", width, name, JSON.stringify(row.scores));
      } finally {
        await ctx.close();
        await rm(profile, { recursive: true, force: true });
      }
    }
  }
}
