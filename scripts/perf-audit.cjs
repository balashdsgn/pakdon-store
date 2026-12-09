const BASE = process.env.BASE || "http://localhost:3000";
const routes = (
  process.env.ROUTES ||
  "/,/catalog,/catalog/paket-vpp,/catalog/vpp-plenka,/product/__FIRST__,/articles,/cart,/wholesale,/about"
).split(",");
const profile = process.env.PROFILE || "slow"; // slow | fast
(async () => {
  const { chromium, devices } = await import("@playwright/test");
  const browser = await chromium.launch();
  const out = [];
  let firstProduct = null;
  try {
    for (let route of routes) {
      const ctx = await browser.newContext({ ...devices["Pixel 5"] });
      if (route === "/cart" && process.env.AUDIT_CART === "filled") {
        const { makeFixture } = await import("./qa-fixture.mjs");
        const lines = await Promise.all([0, 1, 2].map(makeFixture));
        await ctx.addInitScript(
          (lines) =>
            localStorage.setItem(
              "pad-shop-cart-v1",
              JSON.stringify({ state: { lines, applied: [] }, version: 0 }),
            ),
          lines,
        );
      }
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Network.enable");
      if (profile === "slow") {
        await cdp.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 150,
          downloadThroughput: (1.6 * 1024 * 1024) / 8,
          uploadThroughput: (750 * 1024) / 8,
        });
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      }
      const reqs = [];
      cdp.on("Network.responseReceived", (e) =>
        reqs.push({
          id: e.requestId,
          url: e.response.url,
          type: e.type,
          mime: e.response.mimeType,
          status: e.response.status,
          encoding:
            e.response.headers["content-encoding"] ||
            e.response.headers["Content-Encoding"] ||
            "identity",
          cache:
            e.response.headers["cache-control"] ||
            e.response.headers["Cache-Control"],
        }),
      );
      const prefetch = new Set(),
        received = new Map(),
        started = new Set();
      cdp.on("Network.requestWillBeSent", ({ requestId, request }) => {
        if (!request.url.startsWith("http")) return;
        started.add(requestId);
        const h = Object.fromEntries(
          Object.entries(request.headers).map(([k, v]) => [k.toLowerCase(), v]),
        );
        if (
          h["next-router-prefetch"] ||
          h["next-router-segment-prefetch"] ||
          /prefetch/.test(h["purpose"] || h["sec-purpose"] || "")
        )
          prefetch.add(requestId);
      });
      cdp.on("Network.dataReceived", ({ requestId, encodedDataLength }) =>
        received.set(
          requestId,
          (received.get(requestId) || 0) + encodedDataLength,
        ),
      );
      const sizes = {};
      function transfer() {
        const byType = {},
          scripts = [],
          requests = [];
        let bytes = 0,
          speculative = 0;
        for (const q of reqs) {
          if (!started.has(q.id)) continue;
          const size = sizes[q.id] ?? received.get(q.id) ?? 0;
          bytes += size;
          if (q.type === "Script")
            scripts.push({
              url: q.url.replace(BASE, ""),
              bytes: size,
              encoding: q.encoding,
            });
          byType[q.type] = (byType[q.type] || 0) + size;
          if (prefetch.has(q.id)) {
            speculative += size;
            requests.push(q.url.replace(BASE, ""));
          }
        }
        return {
          bytes,
          byType,
          scripts,
          prefetchBytes: speculative,
          prefetchRequests: requests,
          inflight: [...started].filter((id) => sizes[id] === undefined).length,
        };
      }
      cdp.on("Network.loadingFinished", (e) => {
        sizes[e.requestId] = e.encodedDataLength;
      });
      await page.addInitScript(() => {
        window.__perf = { lcp: 0, lcpEl: "", cls: 0, shifts: [], long: 0 };
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) {
            window.__perf.lcp = e.startTime;
            const node = e.element;
            const source = e.url || node?.currentSrc || node?.src || "";
            window.__perf.lcpUrl = source.startsWith("data:")
              ? source.slice(0, 60)
              : source;
            window.__perf.lcpEl = [
              node?.tagName,
              source ||
                node?.className ||
                node?.textContent?.trim().slice(0, 100),
            ]
              .filter(Boolean)
              .join(" ");
          }
        }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((l) => {
          for (const e of l.getEntries())
            if (!e.hadRecentInput) {
              window.__perf.cls += e.value;
              window.__perf.shifts.push([
                Math.round(e.startTime),
                +e.value.toFixed(4),
                (e.sources || [])
                  .map(
                    (s) =>
                      s.node &&
                      (s.node.className || s.node.nodeName)
                        .toString()
                        .slice(0, 50),
                  )
                  .join("|"),
              ]);
            }
        }).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver((l) => {
          for (const e of l.getEntries())
            window.__perf.long += Math.max(0, e.duration - 50);
        }).observe({ type: "longtask", buffered: true });
      });
      if (route.includes("__FIRST__"))
        route = route.replace("__FIRST__", firstProduct);
      const t0 = Date.now();
      const navigation = await page.goto(BASE + route, {
        waitUntil: "load",
        timeout: 120000,
      });
      const expectedStatus = ["/wholesale", "/about"].includes(route)
        ? 404
        : 200;
      if (navigation?.status() !== expectedStatus) {
        throw Error(
          route +
            " HTTP " +
            navigation?.status() +
            ", expected " +
            expectedStatus,
        );
      }
      const loadMs = Date.now() - t0;
      await page.waitForTimeout(2500);
      if (!firstProduct)
        firstProduct = await page.evaluate(() => {
          const a = document.querySelector('a[href^="/product/"]');
          return a && a.getAttribute("href").split("/product/")[1];
        });
      const nav = await page.evaluate(() => {
        const n = performance.getEntriesByType("navigation")[0];
        const p = performance.getEntriesByName("first-contentful-paint")[0];
        return {
          ttfb: Math.round(n.responseStart),
          fcp: p ? Math.round(p.startTime) : null,
          dcl: Math.round(n.domContentLoadedEventEnd),
        };
      });
      const perf = await page.evaluate(() => window.__perf);
      const initial = transfer();
      const browserState = await page.evaluate(() => ({
        connection: navigator.connection?.effectiveType || null,
        cartLines: document.querySelectorAll(".ck-line").length,
      }));
      if (
        route === "/cart" &&
        process.env.AUDIT_CART === "filled" &&
        browserState.cartLines !== 3
      )
        throw Error(
          "Expected three visible cart lines, found " + browserState.cartLines,
        );
      // Scroll test: human-like scroll, record pop-ins
      const pop = await page.evaluate(async () => {
        const seen = new Map();
        const io = new IntersectionObserver(
          (es) => {
            for (const e of es)
              if (e.isIntersecting && !seen.has(e.target))
                seen.set(e.target, {
                  t: performance.now(),
                  ready: e.target.complete && e.target.naturalWidth > 0,
                });
          },
          { threshold: 0.01 },
        );
        const watch = () =>
          document.querySelectorAll("img").forEach((i) => {
            if (!i.__w) {
              i.__w = 1;
              io.observe(i);
              i.addEventListener("load", () => {
                const s = seen.get(i);
                if (s && !s.ready && !s.loadedAt)
                  s.loadedAt = performance.now();
              });
            }
          });
        watch();
        const H = document.documentElement.scrollHeight;
        let y = 0;
        while (y < H - innerHeight && y < 30000) {
          y += 300;
          scrollTo(0, y);
          watch();
          await new Promise((r) => setTimeout(r, 120));
        }
        await new Promise((r) => setTimeout(r, 4000));
        const res = [];
        for (const [img, s] of seen) {
          const r = img.getBoundingClientRect();
          if (r.width * r.height < 2000) continue;
          if (!s.ready)
            res.push({
              src: (img.currentSrc || img.src)
                .replace(location.origin, "")
                .slice(0, 100),
              delay: s.loadedAt ? Math.round(s.loadedAt - s.t) : "never",
              w: Math.round(r.width),
              lazy: img.loading,
              bg: getComputedStyle(img.parentElement).backgroundColor,
            });
        }
        return { total: seen.size, late: res };
      });
      const byType = {};
      let total = 0;
      const imgs = [];
      for (const r of reqs) {
        const s = sizes[r.id] || 0;
        total += s;
        const k = r.type;
        byType[k] = (byType[k] || 0) + s;
        if (r.type === "Image")
          imgs.push([
            Math.round(s / 1024),
            r.url.replace(BASE, "").slice(0, 110),
          ]);
      }
      imgs.sort((a, b) => b[0] - a[0]);
      out.push({
        route,
        loadMs,
        httpStatus: navigation.status(),
        ...nav,
        lcp: Math.round(perf.lcp),
        lcpEl: perf.lcpEl,
        lcpUrl: perf.lcpUrl,
        cls: +perf.cls.toFixed(3),
        shifts: perf.shifts.slice(0, 6),
        tbt: Math.round(perf.long),
        totalKB: Math.round(total / 1024),
        byTypeKB: Object.fromEntries(
          Object.entries(byType).map(([k, v]) => [k, Math.round(v / 1024)]),
        ),
        reqCount: reqs.length,
        topImgs: imgs.slice(0, 5),
        scroll: {
          total: pop.total,
          lateCount: pop.late.length,
          late: pop.late.slice(0, 8),
        },
      });
      Object.assign(out.at(-1), {
        initial,
        afterScroll: transfer(),
        browserState,
      });
      console.error(
        route,
        "LCP",
        Math.round(perf.lcp),
        "TBT",
        Math.round(perf.long),
        "initial KiB",
        Math.round(initial.bytes / 1024),
        "late",
        pop.late.length,
      );
      await ctx.close();
    }
    console.log(JSON.stringify(out, null, 1));
  } finally {
    await browser.close();
  }
})();
