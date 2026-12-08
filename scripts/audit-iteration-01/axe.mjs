import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  chromium,
  out,
  phase,
  pkg,
  prepare,
  profile,
  routes,
  saveJson,
  technicalRoutes,
} from "./runtime.mjs";
const { default: AxeModule } = await import(
  pathToFileURL(pkg("@axe-core/playwright")).href
);
const AxeBuilder = AxeModule.AxeBuilder ?? AxeModule.default ?? AxeModule;
const technical = process.env.AUDIT_EXTRA === "states";
const checklist = technical ? technicalRoutes : await routes();
const results = [];
const browser = await chromium.launch();
try {
  const queue = [
    ...checklist.flatMap((route) => [
      [390, 844, route],
      [1440, 900, route],
    ]),
  ];
  await Promise.all(
    Array.from({ length: Number(process.env.AUDIT_JOBS ?? 2) }, async () => {
      for (let task; (task = queue.shift());) {
        const [width, height, [id, path, cart]] = task;
        const ctx = await browser.newContext(profile(width, height));
        try {
          const page = await ctx.newPage();
          page.setDefaultTimeout(7500);
          await prepare(page, path, cart);
          const { violations, incomplete, passes } = await new AxeBuilder({
            page,
          }).analyze();
          const record = (v) => ({
            rule: v.id,
            impact: v.impact,
            description: v.help,
            help: v.helpUrl,
            elements: v.nodes.map((n) => ({
              target: n.target,
              summary: n.failureSummary,
            })),
          });
          results.push({
            id,
            path: id === "order-success" ? "/order/success/[id]" : path,
            width,
            violations: violations.map(record),
            incomplete: incomplete.map((v) => v.id),
            passingRules: passes.length,
          });
        } catch (error) {
          results.push({
            id,
            width,
            error: String(error).split("\n").slice(0, 4).join(" "),
          });
        } finally {
          await ctx.close();
        }
        if (results.length % 10 === 0)
          console.log("axe " + results.length + "/" + checklist.length * 2);
      }
    }),
  );
} finally {
  await browser.close();
}
results.sort((a, b) => a.id.localeCompare(b.id) || a.width - b.width);
await saveJson(
  join(out, phase, technical ? "axe-states.json" : "axe.json"),
  results,
);
const errors = results.filter((r) => r.error);
const critical = results.flatMap((r) =>
  (r.violations ?? []).filter((v) => v.impact === "critical"),
);
const serious = results.flatMap((r) =>
  (r.violations ?? []).filter((v) => v.impact === "serious"),
);
console.log(
  results.length +
    " проверок, " +
    errors.length +
    " ошибок запуска, " +
    critical.length +
    " критических и " +
    serious.length +
    " серьёзных нарушений (правило × экран)",
);
if (errors.length || critical.length) process.exitCode = 1;
