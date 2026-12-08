import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  chromium,
  base,
  out,
  phase,
  saveJson,
} from "../audit-iteration-01/runtime.mjs";
const expected = [
  ["/", ".hero-carousel"],
  ["/catalog/paket-vpp", ".category-hero"],
  ["/calculator", ".calculator"],
  ["/articles", ".ed-grid"],
  ["/wholesale", ".ed-wholesale-hero"],
  ["/product/paket-vpp", ".gallery"],
  ["/cart", "main"],
];
if (process.env.QA_EXPECT_ABOUT !== "0") expected.push(["/about", "main h1"]);
const browser = await chromium.launch();
const record = {
  base,
  phase,
  time: new Date().toISOString(),
  buildId: process.env.QA_BUILD_ID ?? null,
  commit: process.env.QA_COMMIT ?? null,
  checks: [],
  errors: [],
  assets: [],
};
try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => record.errors.push(String(error)));
  const allAssets = new Set();
  for (const [path, selector] of expected) {
    const res = await page.goto(base + path, {
      waitUntil: "domcontentloaded",
      timeout: 17000,
    });
    if (!res || res.status() !== 200)
      throw Error(path + " HTTP " + res?.status());
    await page
      .locator("html[data-shop-ready=true] main")
      .waitFor({ timeout: 7000 });
    await page
      .locator(selector)
      .first()
      .waitFor({ state: "attached", timeout: 3500 });
    const data = await page.evaluate(() => ({
      title: document.title,
      mainHeading: document.querySelector("main h1")?.textContent,
      assets: [
        ...document.querySelectorAll("script[src],link[rel=stylesheet][href]"),
      ]
        .map((e) => e.getAttribute("src") || e.getAttribute("href"))
        .filter((s) => s?.startsWith("/_next/static/")),
    }));
    data.assets.forEach((v) => allAssets.add(v));
    record.checks.push({
      path,
      selector,
      http: res.status(),
      title: data.title,
      heading: data.mainHeading,
      hydrated: true,
    });
  }
  for (const url of [...allAssets].sort()) {
    const resp = await page.request.get(base + url);
    if (!resp.ok()) throw Error("Ресурс " + url + " " + resp.status());
    record.assets.push({
      url,
      sha256: createHash("sha256")
        .update(await resp.body())
        .digest("hex"),
    });
  }
  record.fingerprint = createHash("sha256")
    .update(JSON.stringify(record.assets))
    .digest("hex");
  record.passed = record.errors.length === 0;
  if (!record.passed) throw Error(record.errors.join("\n"));
} catch (e) {
  record.passed = false;
  record.failure = e.message.split("\n")[0];
  throw e;
} finally {
  await saveJson(join(out, phase, "preflight.json"), record);
  if (record.passed)
    await saveJson(
      join(out, phase, "builds", record.fingerprint + ".json"),
      record,
    );
  await browser.close();
}
console.log(
  record.checks.length +
    " маршрутов с HTTP 200 и гидрацией. " +
    record.assets.length +
    " статических ресурсов. " +
    record.fingerprint,
);
