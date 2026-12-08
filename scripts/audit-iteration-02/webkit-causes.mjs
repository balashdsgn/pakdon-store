import { webkit, devices } from "@playwright/test";
const b = await webkit.launch();
const probes = {
  original: "",
  "root-exact-head-h": "html{scroll-padding-top:var(--head-h);}",
  "root-anchor-only": "html{overflow-anchor:none;}",
  "root-exact-combined":
    "html{scroll-padding-top:var(--head-h);overflow-anchor:none;}",
  "root-specificity": "html:root {scroll-padding-top:var(--head-h);}",
  "header-fixed-with-anchor":
    ".site-head{overflow-anchor:none;position:fixed;inset:0 0 auto;} body{padding-top:var(--head-h)}",
};
try {
  for (const [id, css] of Object.entries(probes)) {
    const c = await b.newContext({
      ...devices["iPhone 13"],
      viewport: { width: 390, height: 844 },
    });
    const p = await c.newPage();
    await p.goto(process.env.TEST_URL);
    await p.locator("html[data-shop-ready=true]").waitFor();
    if (css) await p.addStyleTag({ content: css });
    const a = await p.evaluate(async () => {
      window.scrollTo({ top: 30, behavior: "instant" });
      const v = [];
      for (let i = 0; i < 8; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        v.push([
          window.scrollY,
          Math.round(
            document.querySelector(".site-head").getBoundingClientRect().top,
          ),
        ]);
      }
      return v;
    });
    const fixed = await p.evaluate(
      () => getComputedStyle(document.documentElement).scrollPaddingTop,
    );
    await p.waitForTimeout(500);
    const end = await p.evaluate(() => [
      window.scrollY,
      Math.round(
        document.querySelector(".site-head").getBoundingClientRect().top,
      ),
    ]);
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await p.waitForTimeout(400);
    const back = await p.evaluate(() => [
      window.scrollY,
      Math.round(
        document.querySelector(".site-head").getBoundingClientRect().top,
      ),
    ]);
    console.log(
      id,
      JSON.stringify({ frames: a, scrollPaddingTop: fixed, end, back }),
    );
    await c.close();
  }
} finally {
  await b.close();
}
