const { chromium, devices } = require('@playwright/test');
const BASE = process.env.BASE || 'http://localhost:3000';
const routes = (process.env.ROUTES || '/,/catalog,/catalog/paket-vpp,/catalog/vpp-plenka,/product/__FIRST__,/articles,/cart,/wholesale,/about').split(',');
const profile = process.env.PROFILE || 'slow'; // slow | fast
(async () => {
  const browser = await chromium.launch();
  const out = [];
  let firstProduct = null;
  for (let route of routes) {
    const ctx = await browser.newContext({ ...devices['Pixel 5'] });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    if (profile === 'slow') {
      await cdp.send('Network.emulateNetworkConditions', { offline:false, latency:150, downloadThroughput:1.6*1024*1024/8, uploadThroughput:750*1024/8 });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    }
    const reqs = [];
    cdp.on('Network.responseReceived', e => reqs.push({ id:e.requestId, url:e.response.url, type:e.type, mime:e.response.mimeType, status:e.response.status, cache:e.response.headers['cache-control']||e.response.headers['Cache-Control'] }));
    const sizes = {};
    cdp.on('Network.loadingFinished', e => { sizes[e.requestId] = e.encodedDataLength; });
    await page.addInitScript(() => {
      window.__perf = { lcp:0, lcpEl:'', cls:0, shifts:[], long:0 };
      new PerformanceObserver(l => { for (const e of l.getEntries()) { window.__perf.lcp = e.startTime; window.__perf.lcpEl = (e.element && (e.element.tagName + ' ' + (e.element.currentSrc||e.element.src||e.element.className||'').toString().slice(0,90))) || e.url; } }).observe({ type:'largest-contentful-paint', buffered:true });
      new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__perf.cls += e.value; window.__perf.shifts.push([Math.round(e.startTime), +e.value.toFixed(4), (e.sources||[]).map(s=>s.node && (s.node.className||s.node.nodeName).toString().slice(0,50)).join('|')]); } }).observe({ type:'layout-shift', buffered:true });
      new PerformanceObserver(l => { for (const e of l.getEntries()) window.__perf.long += Math.max(0, e.duration - 50); }).observe({ type:'longtask', buffered:true });
    });
    if (route.includes('__FIRST__')) route = route.replace('__FIRST__', firstProduct);
    const t0 = Date.now();
    await page.goto(BASE + route, { waitUntil: 'load', timeout: 120000 });
    const loadMs = Date.now() - t0;
    await page.waitForTimeout(2500);
    if (!firstProduct) firstProduct = await page.evaluate(() => { const a = document.querySelector('a[href^="/product/"]'); return a && a.getAttribute('href').split('/product/')[1]; });
    const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const p = performance.getEntriesByName('first-contentful-paint')[0]; return { ttfb: Math.round(n.responseStart), fcp: p ? Math.round(p.startTime) : null, dcl: Math.round(n.domContentLoadedEventEnd) }; });
    const perf = await page.evaluate(() => window.__perf);
    // Scroll test: human-like scroll, record pop-ins
    const pop = await page.evaluate(async () => {
      const seen = new Map();
      const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting && !seen.has(e.target)) seen.set(e.target, { t: performance.now(), ready: e.target.complete && e.target.naturalWidth > 0 }); }, { threshold: 0.01 });
      const watch = () => document.querySelectorAll('img').forEach(i => { if (!i.__w) { i.__w = 1; io.observe(i); i.addEventListener('load', () => { const s = seen.get(i); if (s && !s.ready && !s.loadedAt) s.loadedAt = performance.now(); }); } });
      watch();
      const H = document.documentElement.scrollHeight; let y = 0;
      while (y < H - innerHeight && y < 30000) { y += 300; scrollTo(0, y); watch(); await new Promise(r => setTimeout(r, 120)); }
      await new Promise(r => setTimeout(r, 4000));
      const res = []; for (const [img, s] of seen) { const r = img.getBoundingClientRect(); if (r.width * r.height < 2000) continue; if (!s.ready) res.push({ src: (img.currentSrc||img.src).replace(location.origin,'').slice(0,100), delay: s.loadedAt ? Math.round(s.loadedAt - s.t) : 'never', w: Math.round(r.width), lazy: img.loading, bg: getComputedStyle(img.parentElement).backgroundColor }); }
      return { total: seen.size, late: res };
    });
    const byType = {}; let total = 0; const imgs = [];
    for (const r of reqs) { const s = sizes[r.id] || 0; total += s; const k = r.type; byType[k] = (byType[k]||0) + s; if (r.type === 'Image') imgs.push([Math.round(s/1024), r.url.replace(BASE,'').slice(0,110)]); }
    imgs.sort((a,b)=>b[0]-a[0]);
    out.push({ route, loadMs, ...nav, lcp: Math.round(perf.lcp), lcpEl: perf.lcpEl, cls: +perf.cls.toFixed(3), shifts: perf.shifts.slice(0,6), tbt: Math.round(perf.long), totalKB: Math.round(total/1024), byTypeKB: Object.fromEntries(Object.entries(byType).map(([k,v])=>[k,Math.round(v/1024)])), reqCount: reqs.length, topImgs: imgs.slice(0,5), scroll: { total: pop.total, lateCount: pop.late.length, late: pop.late.slice(0,8) } });
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
