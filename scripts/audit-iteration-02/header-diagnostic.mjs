import { chromium, webkit, devices } from "@playwright/test";
for (const [engine, device] of [
  [webkit, "iPhone 13"],
  [chromium, "Pixel 7"],
]) {
  const b = await engine.launch();
  try {
    const c = await b.newContext({
      ...devices[device],
      viewport: { width: 390, height: 844 },
    });
    const p = await c.newPage();
    await p.goto(process.env.TEST_URL);
    await p.locator("html[data-shop-ready=true]").waitFor();
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(500);
    const a = await p.evaluate(async () => {
      const h = document.querySelector(".site-head"),
        frames = [];
      const capture = (phase) =>
        frames.push([
          phase,
          Math.round(performance.now()),
          window.scrollY,
          document.scrollingElement.scrollTop,
          window.visualViewport.pageTop,
          Math.round(h.getBoundingClientRect().top * 10) / 10,
          getComputedStyle(document.documentElement).getPropertyValue(
            "--head-offset",
          ),
        ]);
      capture("start");
      window.scrollTo({ top: 30, behavior: "instant" });
      capture("called");
      for (let i = 0; i < 34; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        capture("r" + i);
      }
      return frames;
    });
    console.log(device, JSON.stringify(a));
    await c.close();
  } finally {
    await b.close();
  }
}
