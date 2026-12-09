import { chromium, devices } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const base = new URL(process.env.TEST_URL);
const dir = process.env.SHOT_DIR;
if (!dir) throw Error("Set SHOT_DIR to the evidence directory.");
await mkdir(dir, { recursive: true });
const browser = await chromium.launch();
const summary = [];
try {
  for (const [id, route, cardIndex] of [
    ["home", "/", 0],
    ["category", "/catalog/paket-vpp", 4],
  ]) {
    const ctx = await browser.newContext({ ...devices["Pixel 5"] });
    try {
      const page = await ctx.newPage();
      const session = await ctx.newCDPSession(page);
      await session.send("Network.enable");
      await session.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 150,
        downloadThroughput: (1.6 * 1024 * 1024) / 8,
        uploadThroughput: (750 * 1024) / 8,
      });
      await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await page.goto(new URL(route, base).href, {
        waitUntil: "domcontentloaded",
      });
      const start = await page
        .locator(".product-card")
        .nth(cardIndex)
        .evaluate((card) => {
          scrollTo({
            top: scrollY + card.getBoundingClientRect().top - 100,
            behavior: "instant",
          });
          return performance.now();
        });
      const samples = [],
        tiles = [],
        w = 240,
        gap = 4;
      for (const at of [0, 150, 400, 800, 1500, 3500]) {
        await page.evaluate(
          async ({ start, at }) => {
            const left = start + at - performance.now();
            if (left > 0)
              await new Promise((resolve) => setTimeout(resolve, left));
          },
          { start, at },
        );
        const state = await page.evaluate((start) => {
          const cards = [...document.querySelectorAll(".product-card")].filter(
            (card) => {
              const box = card.getBoundingClientRect();
              return (
                box.top < innerHeight &&
                box.bottom > 0 &&
                box.right > 0 &&
                box.left < innerWidth
              );
            },
          );
          return {
            ms: Math.round(performance.now() - start),
            scrollY,
            cards: cards.map((card) => {
              const img = card.querySelector(".card-photo-slide img");
              if (!img) return { image: false };
              let placeholder = false;
              for (
                let node = img;
                node && node !== card;
                node = node.parentElement
              ) {
                if (
                  getComputedStyle(node).backgroundImage.includes("data:image")
                )
                  placeholder = true;
              }
              const previewLayer =
                img.parentElement &&
                getComputedStyle(img.parentElement, "::before");
              const hasLayer = Boolean(
                previewLayer?.backgroundImage.includes("data:image") &&
                previewLayer.content !== "none",
              );
              const svg =
                img.parentElement?.querySelector("svg") ||
                img.closest(".card-photo-slide")?.querySelector("svg");
              return {
                image: true,
                ready: img.complete && img.naturalWidth > 0,
                placeholder: placeholder || hasLayer,
                previewLayerOpacity: hasLayer ? previewLayer.opacity : null,
                overlay: svg ? getComputedStyle(svg).opacity : null,
                opacity: getComputedStyle(img).opacity,
              };
            }),
          };
        }, start);
        const { data } = await session.send("Page.captureScreenshot", {
          format: "jpeg",
          quality: 75,
        });
        state.endMs = await page.evaluate(
          (start) => Math.round(performance.now() - start),
          start,
        );
        samples.push(state);
        const image = await sharp(Buffer.from(data, "base64"))
          .resize({ width: w })
          .png()
          .toBuffer();
        const title = Buffer.from(
          '<svg width="240" height="28"><rect width="100%" height="100%" fill="white"/><text x="8" y="20" font-family="Arial" font-size="15">' +
            state.ms +
            " ms</text></svg>",
        );
        tiles.push(
          { input: image, left: (w + gap) * (samples.length - 1), top: 28 },
          { input: title, left: (w + gap) * (samples.length - 1), top: 0 },
        );
      }
      const h = (await sharp(tiles[0].input).metadata()).height;
      await sharp({
        create: {
          width: samples.length * (w + gap) - gap,
          height: h + 28,
          channels: 3,
          background: "white",
        },
      })
        .composite(tiles)
        .webp({ quality: 86 })
        .toFile(path.join(dir, id + "-scroll.webp"));
      summary.push({ route, cardIndex, device: "Pixel 5", samples });
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
await writeFile(
  path.join(dir, "scroll.json"),
  JSON.stringify(summary, null, 2) + "\n",
);
