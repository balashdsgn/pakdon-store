import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import {
  articlePath,
  chromium,
  choose,
  out,
  prepare,
  profile,
  saveJson,
  sharp,
  swipe,
} from "./runtime.mjs";
const run = promisify(execFile);
const wait = (p, ms = 550) => p.waitForTimeout(ms);
const button = (p, name) =>
  p.getByRole("button", { name }).filter({ visible: true }).first();
const cards = (p) => p.locator(".product-grid .product-card");
const invoice = (p) => choose(p, "Способы оплаты", "Счёт");
const setupScroll = async (el) => {
  await el.scrollIntoViewIfNeeded();
};
const samples = [
  {
    id: "menu",
    size: "mobile",
    title: "Открытие и закрытие меню",
    path: "/",
    async action(p) {
      await button(p, /Открыть меню/).tap();
      const dialog = p.getByRole("dialog");
      await dialog.waitFor();
      await wait(p, 640);
      await dialog
        .getByRole("button", { name: /Закрыть/ })
        .first()
        .tap();
      await dialog.waitFor({ state: "hidden" });
    },
  },
  {
    id: "search",
    size: "mobile",
    title: "Поиск по магазину",
    path: "/",
    async action(p) {
      await p
        .getByLabel("Поиск по магазину", { exact: true })
        .filter({ visible: true })
        .first()
        .tap();
      const cancel = button(p, "Отмена");
      await cancel.waitFor();
      await p.locator("input:focus").pressSequentially("пакет", { delay: 95 });
      await p
        .getByText(/Показать все результаты/)
        .filter({ visible: true })
        .first()
        .waitFor();
      await wait(p, 680);
      await cancel.tap();
    },
  },
  {
    id: "add-repeat",
    size: "mobile",
    title: "Добавление товара и удержание плюса",
    path: "/catalog/paket-vpp",
    async setup(p) {
      await setupScroll(
        cards(p)
          .first()
          .getByRole("button", { name: "В корзину", exact: true }),
      );
    },
    async action(p) {
      const card = cards(p).first();
      await card.getByRole("button", { name: "В корзину", exact: true }).tap();
      await wait(p);
      const plus = card.getByRole("button", { name: /Увеличить количество/ }),
        b = await plus.boundingBox();
      if (!b) throw Error("Кнопка «+» не видна");
      await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await p.mouse.down();
      await wait(p, 1550);
      await p.mouse.up();
      await wait(p, 330);
      const count = await p.evaluate(
        () =>
          JSON.parse(localStorage.getItem("pad-shop-cart-v1")).state.lines[0]
            ?.packs,
      );
      if (!(count > 6))
        throw Error("После удержания в корзине " + count + " упаковок");
    },
  },
  {
    id: "swipe-undo",
    size: "mobile",
    title: "Свайп для удаления и возврат товара",
    path: "/cart",
    async action(p) {
      const rows = p.locator(".ck-line"),
        names = await rows.locator(".ck-line-body p").allTextContents();
      await swipe(p, p.locator(".ck-line-front").nth(1), 0.66);
      await wait(p);
      if ((await rows.count()) !== 2) throw Error("Позиция не удалилась");
      await button(p, "Отменить").tap();
      await wait(p);
      const back = await rows.locator(".ck-line-body p").allTextContents();
      if (JSON.stringify(back) !== JSON.stringify(names))
        throw Error("Порядок товаров изменился");
    },
  },
  {
    id: "product-transition",
    size: "mobile",
    title: "Переход из карточки в товар и обратно",
    path: "/catalog/paket-vpp",
    async setup(p) {
      await setupScroll(cards(p).first());
    },
    async action(p) {
      const card = cards(p).first();
      await card.getByRole("button", { name: "Фото 2", exact: true }).tap();
      await card
        .locator(".photo-dots button[aria-pressed=true]")
        .nth(0)
        .waitFor();
      await wait(p, 420);
      await card.locator("h3 a").tap();
      await p.waitForURL(/\/product\//);
      await p
        .locator(".gallery .thumbs button:nth-child(2)[aria-pressed=true]")
        .waitFor();
      await wait(p, 830);
      const back = button(p, /Назад в каталог/);
      if (await back.isVisible()) await back.tap();
      else await p.goBack();
      await p.waitForURL(/\/catalog\/paket-vpp/);
    },
  },
  {
    id: "payment",
    size: "mobile",
    title: "Выбор способа оплаты",
    path: "/cart",
    async setup(p) {
      await setupScroll(
        p.getByRole("group", { name: "Способы оплаты", exact: true }),
      );
    },
    async action(p) {
      for (const v of ["По карте", "СБП", "Счёт"]) {
        await choose(p, "Способы оплаты", v);
        await wait(p, 700);
      }
    },
  },
  {
    id: "inn",
    size: "mobile",
    title: "Автозаполнение реквизитов по ИНН",
    path: "/cart",
    async setup(p) {
      await invoice(p);
      await setupScroll(p.getByRole("textbox", { name: "ИНН", exact: true }));
    },
    async action(p) {
      await p
        .getByRole("textbox", { name: "ИНН", exact: true })
        .pressSequentially("6122017154", { delay: 95 });
      await p.waitForFunction(() =>
        [...document.querySelectorAll("input")].some((el) =>
          el.value.includes("ПолиАэрПак"),
        ),
      );
      await wait(p, 770);
    },
  },
  {
    id: "hover-press",
    size: "desktop",
    title: "Наведение и нажатие кнопки",
    path: "/",
    async action(p) {
      const target = p.locator(".hero-slide .promo-finance button").first();
      await target.hover();
      await wait(p);
      await p.mouse.down();
      await wait(p, 220);
      await p.mouse.up();
      await p.getByRole("dialog").waitFor();
      await wait(p, 510);
      await p.keyboard.press("Escape");
    },
  },
  {
    id: "navigation",
    size: "desktop",
    title: "Плашка активного пункта каталога",
    path: "/catalog/paket-vpp",
    async action(p) {
      const menu = p.locator(".nav-card:visible").first();
      await menu.locator('a[href="/calculator"]').click();
      await p.waitForURL(/\/calculator$/);
      await wait(p, 680);
      await menu.locator('a[href="/wholesale"]').click();
      await p.waitForURL(/\/wholesale$/);
    },
  },
  {
    id: "filters",
    size: "desktop",
    title: "Фильтрация товаров",
    path: "/catalog/paket-vpp",
    async action(p) {
      await button(p, "Фильтры").click();
      const d = p.getByRole("dialog", { name: /Фильтры/ });
      await d.waitFor();
      await wait(p, 450);
      await d
        .getByRole("button", { name: /Белый крафт/i })
        .first()
        .click();
      await wait(p, 470);
      await d.getByRole("button", { name: /Показать.+товар/ }).click();
      await p.waitForURL(/cover=kraft/);
    },
  },
  {
    id: "lightbox",
    size: "desktop",
    title: "Полноэкранная галерея товара",
    path: "/product/paket-vpp",
    async action(p) {
      await button(p, /Открыть фотографии товара/).click();
      const d = p.getByRole("dialog");
      await d.waitFor();
      await wait(p, 510);
      await p.keyboard.press("ArrowRight");
      await wait(p, 650);
      if (!/2\s*\/\s*\d+/.test(await d.innerText()))
        throw Error("Стрелка не переключила фото");
      await p.keyboard.press("ArrowLeft");
      await wait(p, 450);
      await p.keyboard.press("Escape");
      await d.waitFor({ state: "hidden" });
    },
  },
  {
    id: "article",
    size: "desktop",
    title: "Содержание и текущий раздел статьи",
    path: articlePath,
    async setup(p) {
      await setupScroll(p.locator(".ed-toc-desktop a").first());
    },
    async action(p) {
      const links = p.locator(".ed-toc-desktop a[href^='#']");
      const count = await links.count();
      if (count < 2) throw Error("Пункты содержания не найдены");
      for (const i of [1, count - 1, 0]) {
        const link = links.nth(i);
        await link.click();
        await wait(p, 850);
        if (!(await link.getAttribute("aria-current")))
          throw Error("Пункт " + i + " не отмечен");
      }
    },
  },
];
const selected = process.env.AUDIT_CLIPS?.split(",");
const browser = await chromium.launch();
const result = [];
try {
  for (const sample of samples.filter(
    (s) => !selected || selected.includes(s.id),
  )) {
    const { size, id, title } = sample;
    const [width, height] = size === "mobile" ? [390, 844] : [1440, 900];
    const folder = join(out, size, "video");
    await mkdir(folder, { recursive: true });
    const tmp = await mkdtemp(join(tmpdir(), "pakdon-iteration-video-"));
    let ctx = null,
      rawVideo = null,
      error = null,
      start = null,
      end = null,
      opening = null;
    try {
      ctx = await browser.newContext(
        profile(width, height, {
          hasTouch: size === "mobile",
          reducedMotion: "no-preference",
          recordVideo: { dir: tmp, size: { width, height } },
        }),
      );
      const pg = await ctx.newPage();
      pg.setDefaultTimeout(5800);
      rawVideo = pg.video();
      await prepare(pg, sample.path, sample.path === "/cart");
      await sample.setup?.(pg);
      await wait(pg, 300);
      opening = await sharp(await pg.screenshot())
        .resize(48, 64, { fit: "fill" })
        .greyscale()
        .raw()
        .toBuffer();
      start = performance.now();
      await wait(pg, 700);
      try {
        await sample.action(pg);
      } catch (e) {
        error = String(e).split("\n").slice(0, 3).join(" ");
      }
      await wait(pg, 640);
      end = performance.now();
      await ctx.close();
      ctx = null;
      const source = await rawVideo.path();
      const duration = Number(
        (
          await run("ffprobe", [
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "csv=p=0",
            source,
          ])
        ).stdout.trim(),
      );
      // Match the genuine settled page in the recorded frames. Browser video timestamps
      // can run ahead of wall time; subtracting wall time alone can cut the opening motion.
      const recorded = (
        await run(
          "ffmpeg",
          [
            "-v",
            "error",
            "-i",
            source,
            "-vf",
            "fps=10,scale=48:64",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "gray",
            "pipe:1",
          ],
          { encoding: "buffer", maxBuffer: 12 * 1024 * 1024 },
        )
      ).stdout;
      const maxStart = Math.max(0, duration - (end - start) / 1000 + 0.35);
      let firstMatch = null;
      for (
        let frame = 0;
        (frame + 2) * opening.length <= recorded.length &&
        frame / 10 <= maxStart;
        frame++
      ) {
        const score = (index) => {
          let sum = 0;
          for (let px = 0; px < opening.length; px++)
            sum += Math.abs(
              recorded[index * opening.length + px] - opening[px],
            );
          return sum / opening.length;
        };
        if (score(frame) < 6 && score(frame + 1) < 6) {
          firstMatch = frame / 10;
          break;
        }
      }
      const trim = Math.max(0, (firstMatch ?? 0) - 0.12);
      const file = id + ".mp4",
        dest = join(folder, file);
      await run("ffmpeg", [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-ss",
        trim.toFixed(3),
        "-i",
        source,
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        dest,
      ]);
      const { stdout } = await run("ffprobe", [
        "-v",
        "error",
        "-show_entries",
        "stream=width,height,nb_frames,duration",
        "-of",
        "json",
        dest,
      ]);
      const stream = JSON.parse(stdout).streams[0];
      if (
        stream.width !== width ||
        stream.height !== height ||
        Number(stream.nb_frames) < 12
      )
        throw Error("Не подтверждены размер или длительность ролика");
      result.push({
        id,
        title,
        size,
        file,
        rawDuration: duration,
        openingFrameMatched: firstMatch !== null,
        trimSeconds: trim,
        ...stream,
        status: error ? "issue" : "passed",
        error,
      });
    } catch (e) {
      result.push({
        id,
        title,
        size,
        status: "error",
        error: String(e).split("\n").slice(0, 3).join(" "),
      });
    } finally {
      if (ctx) await ctx.close();
      await rm(tmp, { recursive: true, force: true });
    }
    console.log(id, result.at(-1).status);
  }
} finally {
  await browser.close();
}
await saveJson(
  join(
    out,
    "after",
    "video" + (selected ? "-" + selected.join("-") : "") + ".json",
  ),
  result,
);
if (result.some((r) => r.status !== "passed")) process.exitCode = 1;
