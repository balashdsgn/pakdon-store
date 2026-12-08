import {
  chromium,
  base,
  out,
  phase,
  fixture,
  seed,
  saveJson,
  sharp,
} from "../audit-iteration-01/runtime.mjs";
import { mkdir, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { routes, cases, animated } from "./cases.mjs";
import { setup, action, target } from "./interactions.mjs";
import { installObserver, summarize } from "./observe.mjs";
const exec = promisify(execFile),
  directory = join(out, phase),
  captureMotion = process.env.QA_VIDEO !== "0";
const scannedBuild = JSON.parse(
  await readFile(join(directory, "preflight.json"), "utf8"),
);
if (!scannedBuild.passed || scannedBuild.base !== base)
  throw Error(
    "Проверка доступности и сборки должна пройти на этом URL до съёмки.",
  );
const widths = (process.env.QA_WIDTHS ?? "390,1440").split(",").map(Number);
const selected = (process.env.QA_CASES ?? Object.keys(cases).join(",")).split(
  ",",
);
const jobs = selected.flatMap((key) => widths.map((width) => ({ key, width })));
const started = new Date().toISOString();
for (const name of ["screens", "video", "data", "raw", "frames"])
  await mkdir(join(directory, name), { recursive: true });
async function leave(p, key, mobile) {
  if (
    ["navigation", "filtersOpen", "sortOpen", "phones", "articleToc"].includes(
      key,
    )
  ) {
    const open = p.getByRole("dialog").filter({ visible: true }).first();
    if (await open.count()) {
      const button = p
        .getByRole("button", {
          name: /^Закрыть меню$|^Закрыть$|^Закрыть окно$/,
        })
        .filter({ visible: true })
        .first();
      if (await button.count()) await button.click();
      else await p.keyboard.press("Escape");
      await p.waitForTimeout(420);
    }
  } else if (key === "searchPanel") {
    await p.keyboard.press("Escape");
  } else if (key === "productDescription") {
    const close = p.getByRole("button", { name: /^Свернуть$/ }).first();
    if (await close.count()) await close.click();
  } else if (key === "checkbox") {
    const ctl = p.getByRole("checkbox").filter({ visible: true }).first();
    if (await ctl.count()) await ctl.click();
  } else if (key === "footer" && !mobile) {
    await p.mouse.move(1, 1);
  }
}
async function screenshot(p, loc, dest, key) {
  if (key === "footer" && loc) {
    await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await p.waitForTimeout(360);
    const area = await loc.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return {
        left: Math.max(0, Math.floor(r.x + scrollX)),
        top: Math.max(0, Math.floor(r.y + scrollY)),
        width: Math.floor(r.width),
        height: Math.floor(r.height),
      };
    });
    const bytes = await p.screenshot({ fullPage: true, scale: "css" });
    const img = sharp(bytes),
      meta = await img.metadata();
    area.width = Math.min(area.width, meta.width - area.left);
    area.height = Math.min(area.height, meta.height - area.top);
    await img.extract(area).png().toFile(dest);
    return { kind: "unmodified full-document crop", rect: area };
  }
  if (!loc) {
    await p.screenshot({ path: dest, scale: "css" });
    return { kind: "viewport" };
  }
  if (!(await loc.count())) throw Error("Проверяемый блок не найден");
  const rect = await loc.boundingBox();
  if (!rect || rect.width < 1 || rect.height < 1)
    throw Error("У проверяемого блока нулевой размер");
  const size = p.viewportSize();
  if (
    (rect.width <= size.width + 1 && rect.height <= size.height * 0.93) ||
    key === "footer"
  ) {
    await loc.screenshot({ path: dest, scale: "css", timeout: 3500 });
    return { kind: "element", rect };
  }
  if (key !== "about")
    await loc.evaluate((el) =>
      el.scrollIntoView({
        block: "start",
        inline: "nearest",
        behavior: "instant",
      }),
    );
  await p.waitForTimeout(140);
  await p.screenshot({ path: dest, scale: "css" });
  return { kind: "viewport", rect };
}
async function clip(file, dest, during) {
  const { stdout } = await exec("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    file,
  ]);
  const raw = Number(stdout.trim());
  const requested = Math.max(2.5, during / 1000);
  const duration = Math.min(5.96, raw);
  await exec("ffmpeg", [
    "-nostdin",
    "-loglevel",
    "error",
    "-y",
    "-i",
    file,
    "-t",
    duration.toFixed(3),
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "23",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    dest,
  ]);
  const check = await exec("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=width,height,nb_frames,duration,r_frame_rate",
    "-of",
    "json",
    dest,
  ]);
  return {
    rawSeconds: raw,
    requestedSeconds: requested,
    completeAction: raw <= 6,
    stream: JSON.parse(check.stdout).streams[0],
  };
}
async function openState(page, c) {
  page.setDefaultTimeout(3300);
  if (c.route === "cart") {
    await page.goto(base + "/robots.txt", { waitUntil: "domcontentloaded" });
    await seed(page, fixture);
  }
  const res = await page.goto(base + routes[c.route], {
    waitUntil: "domcontentloaded",
    timeout: 20000,
  });
  if (!res || res.status() !== 200) return res?.status() ?? null;
  await page
    .locator("html[data-shop-ready=true] main")
    .waitFor({ timeout: 8000 });
  await page.evaluate(() => document.fonts.ready);
  if (c.route === "cart") {
    const lines = page.locator(".ck-line");
    await lines.first().waitFor({ state: "attached", timeout: 8000 });
    if ((await lines.count()) !== fixture.length)
      throw Error(
        "После гидрации не появились все три позиции демонстрационной корзины",
      );
  }
  return res.status();
}
async function recordStateImage(options, key, c, id) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const state = {};
  const file = join(directory, "screens", id + ".png");
  try {
    const status = await openState(page, c);
    if (status !== 200) throw Error("HTTP " + status);
    await setup(page, key, c, options.isMobile);
    if (!["hero", "tiles", "featured"].includes(key))
      await action(page, key, c, options.isMobile);
    await page.waitForTimeout(430);
    state.crop = await screenshot(
      page,
      await target(page, key, c, options.isMobile),
      file,
      key,
    );
  } catch (e) {
    state.cropError = e.message.split("\n")[0];
    await page
      .screenshot({ path: file, scale: "css", timeout: 3300 })
      .catch(() => {});
  } finally {
    await context.close();
  }
  return state;
}
const browser = await chromium.launch();
const records = [];
async function run({ key, width }) {
  const c = cases[key];
  if (!c) throw Error("Неизвестный сценарий " + key);
  const mobile = width < 768,
    height = mobile ? 844 : 900,
    id = key + "-" + width;
  const shouldRecord = captureMotion && animated.includes(key);
  const options = {
    viewport: { width, height },
    deviceScaleFactor: 1,
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: "no-preference",
    locale: "ru-RU",
  };
  const stateImage = await recordStateImage(options, key, c, id);
  const context = await browser.newContext(options);
  const packets = [];
  await context.exposeBinding("__auditReceive", (_, b) => {
    packets.push(b);
  });
  await context.addInitScript(installObserver);
  const page = await context.newPage();
  page.setDefaultTimeout(3300);
  const info = {
    key,
    width,
    height,
    title: c.title,
    keys: c.keys,
    base,
    profile: "эмуляция Playwright Chromium",
    time: new Date().toISOString(),
    build: {
      commit: scannedBuild.commit,
      id: scannedBuild.buildId,
      fingerprint: scannedBuild.fingerprint,
    },
    measurement:
      "Независимый контекст; создание скриншотов не входит в окно измерения движения",
    ...stateImage,
  };
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const raw = join(directory, "raw", id + ".webm");
  let recording = false;
  let span = 0;
  try {
    info.httpStatus = await openState(page, c);
    if (info.httpStatus !== 200) throw Error("HTTP " + info.httpStatus);
    await setup(page, key, c, mobile);
    await page.waitForTimeout(100);
    if (shouldRecord) {
      await page.screencast.start({ path: raw, size: { width, height } });
      recording = true;
    }
    const start = Date.now();
    await page.evaluate(() => window.__auditMotion.start());
    await page.waitForTimeout(360);
    try {
      info.interaction = await action(page, key, c, mobile);
    } catch (e) {
      info.interactionError = e.message.split("\n")[0];
    }
    await page.waitForTimeout(450);
    if (shouldRecord && !info.interactionError) await leave(page, key, mobile);
    if (shouldRecord)
      await page.waitForTimeout(Math.max(420, 2650 - (Date.now() - start)));
    info.supportsLayoutShifts = await page.evaluate(
      () => window.__auditMotion.supported,
    );
    await page.evaluate(() => window.__auditMotion.stop());
    await page.waitForTimeout(40);
    span = Date.now() - start;
  } catch (e) {
    info.error = e.message.split("\n")[0];
  } finally {
    if (recording) await page.screencast.stop();
    await context.close();
  }
  if (recording) {
    if (span > 0) {
      try {
        info.video = await clip(
          raw,
          join(directory, "video", id + ".mp4"),
          span,
        );
      } catch (e) {
        info.videoError = e.message.split("\n")[0];
      }
    }
    await rm(raw, { force: true });
  }
  const motion = summarize(packets);
  info.motion = {
    frameCount: motion.frameCount,
    raw: motion.raw,
    cls: motion.cls,
    layoutShiftCount: motion.layoutShiftCount,
  };
  info.runtimeErrors = errors;
  await saveJson(join(directory, "data", id + ".frames.json"), motion);
  await saveJson(join(directory, "data", id + ".json"), info);
  records.push(info);
  console.log(
    id,
    info.httpStatus,
    info.error ?? info.interactionError ?? info.cropError ?? "captured",
    info.video?.stream?.duration ?? "",
    motion.raw,
  );
}
try {
  let next = 0;
  const limit = Math.min(Number(process.env.QA_JOBS ?? 2), jobs.length);
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (next < jobs.length) await run(jobs[next++]);
    }),
  );
} finally {
  await browser.close();
}
await saveJson(join(directory, "last-run.json"), {
  start: started,
  finished: new Date().toISOString(),
  base,
  widths,
  selected,
  total: records.length,
});
