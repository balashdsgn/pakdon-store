import { join } from "node:path";
import {
  chromium,
  base,
  out,
  phase,
  fixture,
  seed,
  saveJson,
} from "../audit-iteration-01/runtime.mjs";
const browser = await chromium.launch();
const result = [];
const pages = {
  home: [
    "/",
    {
      header: ".site-head",
      promo: ".hero-slide[aria-hidden=false] .promo-banner",
      art: ".hero-slide[aria-hidden=false] .promo-art",
      categories: ".category-strip, .tile-wrap, .all-tiles",
      tiles: ".category-tile",
      headings: ".product-rail h2",
      buttons: ".product-card .btn.primary",
      tags: ".product-card .badge",
      prices: ".product-card .card-price",
      dots: ".hero-dots button, .hero-dots i",
      chat: ".dock-chat",
      side: ".side .nav-card",
      footer: "footer",
      legal: "footer .footer-legal > *",
    },
  ],
  category: [
    "/catalog/paket-vpp",
    {
      cover: ".category-hero",
      art: ".category-hero img",
      stats: ".category-hero dl, .category-hero .stat",
      filters: ".filters-row button",
      cards: ".product-grid .product-card",
      cardPrices: ".product-grid .card-price",
      tags: ".product-grid .badge",
    },
  ],
  product: [
    "/product/paket-vpp",
    {
      gallery: ".gallery",
      first: ".product-gallery-slide:first-child",
      next: ".product-gallery-slide:nth-child(2)",
      photoTags: ".product-photo-badges .badge",
      variants: ".variants fieldset",
      buy: ".product-bottom, .detail-actions",
      share: 'button[aria-label*="Поделиться"]',
      sticky: ".product-sticky",
      description: ".detail-specs",
      cert: ".certificates",
      tags: ".product-tier-tags .badge",
    },
  ],
  cart: [
    "/cart",
    {
      summary: ".ck-summary",
      line: ".ck-line",
      quantity: ".ck-line .stepper, .ck-line .quantity",
      fixed: ".ck-bottom-bar",
      checkout: ".ck-fixed-submit",
      legal: "[role=checkbox],input[type=checkbox]",
      steps: ".ck-method-panel",
    },
  ],
  about: [
    "/about",
    {
      hero: ".about-hero",
      img: ".about-hero img",
      stats: ".about-stats",
      sections: ".about-page section, main section",
      cards: ".category-tile",
      contacts: 'main a[href^="tel:"]',
    },
  ],
  wholesale: [
    "/wholesale",
    {
      hero: ".ed-wholesale-hero",
      art: ".ed-wholesale-hero img",
      form: "#catalog-request",
      contacts: "main [role=checkbox]",
      stats: ".ed-wholesale-table, .wholesale-mobile-prices",
    },
  ],
  articles: ["/articles", { chips: ".ed-filterbar button", cards: ".ed-card" }],
  calculator: [
    "/calculator",
    {
      form: ".calculator",
      photo: ".bag-illustration",
      result: ".calc-result",
      price: ".calc-price",
      hint: ".calc-result button",
    },
  ],
};
async function metrics(locator) {
  return locator.evaluateAll((els) =>
    els
      .filter((e) => e.getBoundingClientRect().width > 0)
      .slice(0, 20)
      .map((e) => {
        const r = e.getBoundingClientRect(),
          s = getComputedStyle(e);
        return {
          text: e.textContent?.trim().slice(0, 100),
          src:
            e.tagName === "IMG"
              ? (e.currentSrc ?? e.getAttribute("src"))
              : undefined,
          x: r.x,
          y: r.y,
          w: r.width,
          h: r.height,
          scrollWidth: e.scrollWidth,
          clientWidth: e.clientWidth,
          scrollHeight: e.scrollHeight,
          clientHeight: e.clientHeight,
          background: s.backgroundColor,
          backgroundImage: s.backgroundImage,
          radius: s.borderRadius,
          color: s.color,
          fontSize: s.fontSize,
          fontWeight: s.fontWeight,
          lineHeight: s.lineHeight,
          gap: s.gap,
          shadow: s.boxShadow,
          textShadow: s.textShadow,
          opacity: s.opacity,
          mask: s.maskImage,
          overflowX: s.overflowX,
          overflowY: s.overflowY,
          scrollbarWidth: s.scrollbarWidth,
          scrollbarColor: s.scrollbarColor,
          padding: [
            s.paddingTop,
            s.paddingRight,
            s.paddingBottom,
            s.paddingLeft,
          ],
          icons: e.querySelectorAll("svg,img").length,
        };
      }),
  );
}
try {
  for (const width of [390, 1440]) {
    const mobile = width < 768,
      c = await browser.newContext({
        viewport: { width, height: mobile ? 844 : 900 },
        isMobile: mobile,
        hasTouch: mobile,
        deviceScaleFactor: 1,
      });
    try {
      const p = await c.newPage();
      await p.goto(base + "/robots.txt");
      await seed(p, fixture);
      for (const [key, [path, blocks]] of Object.entries(pages)) {
        const res = await p.goto(base + path, {
          waitUntil: "domcontentloaded",
        });
        if (res.status() !== 200) {
          result.push({ width, key, http: res.status() });
          continue;
        }
        await p.locator("html[data-shop-ready=true] main").waitFor();
        await p.evaluate(() => document.fonts.ready);
        if (key === "cart") await p.locator(".ck-line").first().waitFor();
        const row = { width, key, http: res.status(), blocks: {} };
        for (const [name, selector] of Object.entries(blocks))
          row.blocks[name] = await metrics(p.locator(selector));
        if (key === "home") {
          const tiles = row.blocks.tiles;
          row.tileGrid = {
            count: tiles.length,
            rows: [...new Set(tiles.map((x) => Math.round(x.y)))]
              .sort((a, b) => a - b)
              .map((y) => ({
                y,
                items: tiles
                  .filter((t) => Math.round(t.y) === y)
                  .map((t) => [t.text, t.x, t.w]),
              })),
            buttonWhiteContrast: await p
              .locator(".product-card .btn.primary")
              .first()
              .evaluate((e) => {
                const s = getComputedStyle(e)
                  .backgroundColor.match(/[\d.]+/g)
                  .slice(0, 3)
                  .map(Number)
                  .map((v) =>
                    (v /= 255) <= 0.04045
                      ? v / 12.92
                      : ((v + 0.055) / 1.055) ** 2.4,
                  );
                return +(
                  1.05 /
                  (s[0] * 0.2126 + s[1] * 0.7152 + s[2] * 0.0722 + 0.05)
                ).toFixed(3);
              })
              .catch(() => null),
          };
        }
        result.push(row);
      }
    } finally {
      await c.close();
    }
  }
} finally {
  await browser.close();
}
await saveJson(join(out, phase, "measurements.json"), { base, result });
