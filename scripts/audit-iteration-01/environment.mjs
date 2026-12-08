import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { arch, platform, release } from "node:os";
import { join } from "node:path";
import { base, out, phase, repo, saveJson } from "./runtime.mjs";

const require = createRequire(join(repo, "package.json"));
const { chromium, webkit, devices } = require("@playwright/test");
const profiles = [
  ["desktop-chrome", chromium, { viewport: { width: 1440, height: 900 } }],
  ["desktop-webkit", webkit, { viewport: { width: 1440, height: 900 } }],
  ["mobile-chrome", chromium, devices["Pixel 7"]],
  ["mobile-webkit", webkit, devices["iPhone 13"]],
];
const observations = [];
const releaseAssets = [];
const nextBuildId = process.env.AUDIT_BUILD_ID ?? null;
for (const [name, engine, profile] of profiles) {
  const browser = await engine.launch({ headless: true });
  try {
    const page = await browser.newPage(profile);
    const response = await page.goto(base, { waitUntil: "domcontentloaded" });
    if (!response?.ok())
      throw Error("Ответ главной страницы: " + response?.status());
    const measured = await page.evaluate(() => ({
      viewport: [innerWidth, innerHeight],
      deviceScaleFactor: devicePixelRatio,
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      touchPoints: navigator.maxTouchPoints,
      userAgent: navigator.userAgent,
      chunks: [...document.scripts]
        .map((script) => script.getAttribute("src"))
        .filter((src) => src?.startsWith("/_next/static/"))
        .sort(),
    }));
    if (!measured.chunks.length)
      throw Error("На странице нет файлов сборки Next.");
    const { chunks, ...state } = measured;
    observations.push({
      name,
      engine: engine.name(),
      version: browser.version(),
      ...state,
      bundleFingerprint: createHash("sha256")
        .update(chunks.join("\n"))
        .digest("hex"),
    });
    if (name === "desktop-chrome") {
      const assets = new Set(chunks);
      for (const route of ["/", "/catalog/paket-vpp"]) {
        if (route !== "/")
          await page.goto(base + route, { waitUntil: "domcontentloaded" });
        const files = await page.evaluate(() => {
          const urls = [
            ...document.querySelectorAll(
              'script[src],link[rel="stylesheet"][href]',
            ),
          ]
            .map((el) => el.getAttribute("src") || el.getAttribute("href"))
            .filter((s) => s?.startsWith("/_next/static/"));
          const photo = document.querySelector(".category-hero img");
          if (photo) {
            const imageUrl = new URL(
              photo.currentSrc || photo.src,
              location.href,
            );
            const path = imageUrl.searchParams.get("url") || imageUrl.pathname;
            if (path.startsWith("/images/")) urls.push(path);
          }
          return urls;
        });
        for (const file of files) assets.add(file);
      }
      for (const path of [...assets].sort()) {
        const asset = await page.request.get(base + path);
        if (!asset.ok()) throw Error("Не получен файл сборки: " + path);
        releaseAssets.push({
          path,
          sha256: createHash("sha256")
            .update(await asset.body())
            .digest("hex"),
        });
      }
    }
  } finally {
    await browser.close();
  }
}
await saveJson(join(out, phase, "environment.json"), {
  capturedAt: new Date().toISOString(),
  base,
  sourceCommit: process.env.AUDIT_COMMIT ?? null,
  nextBuildId,
  releaseFingerprint: createHash("sha256")
    .update(JSON.stringify({ nextBuildId, releaseAssets }))
    .digest("hex"),
  releaseAssets,
  playwright: require("@playwright/test/package.json").version,
  node: process.version,
  os: [platform(), release(), arch()].join(" "),
  deviceCoverage:
    "Четыре headless-профиля Playwright. Pixel 7 и iPhone 13 эмулируются. Проверка на физических устройствах не проводилась.",
  profiles: observations,
});
