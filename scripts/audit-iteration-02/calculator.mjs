import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import {
  chromium,
  base,
  out,
  phase,
  saveJson,
} from "../audit-iteration-01/runtime.mjs";
const root = join(out, phase, "calculator-photos");
await mkdir(root, { recursive: true });
const colors = [
  ["transparent", "Прозрачный", "330:5750", "330:5782"],
  ["white", "Белый", "330:5800", "330:5832"],
  ["silver", "Металлизированный", "330:5750", "330:5782"],
];
const shapes = [
  ["without", "Без клапана"],
  ["with", "Клапан + клеевой слой"],
];
const browser = await chromium.launch();
const rows = [];
async function choose(p, label, value) {
  const trigger = p
    .locator('.form-select[aria-label^="' + label + '"]')
    .filter({ visible: true })
    .first();
  if ((await trigger.getAttribute("aria-label")).includes(value)) return;
  await trigger.click();
  const option = p
    .getByRole("option", { name: value, exact: true })
    .or(p.getByRole("button", { name: value, exact: true }))
    .filter({ visible: true })
    .first();
  await option.click();
  await p.waitForTimeout(380);
}
try {
  for (const width of [390, 1440]) {
    const mobile = width < 768;
    const c = await browser.newContext({
      viewport: { width, height: mobile ? 844 : 900 },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: 1,
    });
    try {
      const p = await c.newPage();
      p.setDefaultTimeout(4500);
      await p.goto(base + "/calculator", { waitUntil: "domcontentloaded" });
      await p.locator("html[data-shop-ready=true] .calculator").waitFor();
      for (const [color, label, noId, yesId] of colors) {
        for (const [valve, option] of shapes) {
          await choose(p, "Цвет", label);
          await choose(p, "Клеевой клапан", option);
          const area = p.locator(".bag-illustration");
          const photo = await area.evaluate((el) => {
            const imgs = [...el.querySelectorAll("image")].map((img) => ({
              url: img.getAttribute("href") || img.getAttribute("xlink:href"),
              opacity: Number(getComputedStyle(img).opacity),
              box: [
                img.x.baseVal.value,
                img.y.baseVal.value,
                img.width.baseVal.value,
                img.height.baseVal.value,
              ],
            }));
            return {
              active: imgs.filter((i) => i.opacity > 0.999),
              fading: imgs.filter(
                (i) => i.opacity > 0.001 && i.opacity < 0.999,
              ),
              name: el.getAttribute("aria-label"),
            };
          });
          const stem = color + "-" + valve + "-" + width;
          await area.screenshot({
            path: join(root, stem + ".png"),
            scale: "css",
          });
          const el = p.locator(".calc-result");
          await el.screenshot({
            path: join(root, stem + "-price.png"),
            scale: "css",
          });
          rows.push({
            width,
            color,
            valve,
            option,
            label,
            source: valve === "with" ? yesId : noId,
            sourceType:
              color === "silver"
                ? "референс геометрии, цвет из §6.1"
                : "прямой вариант Figma",
            file: stem + ".png",
            price: await el.innerText(),
            textShadow: await el
              .locator(".calc-price")
              .evaluate((el) => getComputedStyle(el).textShadow),
            photo,
          });
        }
      }
      await saveJson(join(root, "values.json"), { base, rows });
    } finally {
      await c.close();
    }
  }
} finally {
  await browser.close();
}
