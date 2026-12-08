import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
export async function checkStyles(directory = "src/styles") {
  const failures = [];
  for (const file of await readdir(directory)) {
    if (!file.endsWith(".css") || file === "tokens.css") continue;
    const css = (await readFile(path.join(directory, file), "utf8")).replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    );
    for (const [index, line] of css.split("\n").entries()) {
      if (
        /#[0-9a-f]{3,8}\b/i.test(line) ||
        [...line.matchAll(/(?<![\w.])(-?\d+(?:\.\d+)?)px\b/g)].some(
          (m) => ![1, 2].includes(Math.abs(Number(m[1]))),
        )
      )
        failures.push(
          file + ":" + (index + 1) + " — цвет или размер вне токенов",
        );
    }
    for (const m of css.matchAll(
      /(?:^|[;{\s])(font-size|font-weight|border-radius|box-shadow|transition-duration)\s*:\s*([^;}]+)/g,
    )) {
      const literals = m[2]
        .replace(/var\(--[\w-]+\)/g, "")
        .replace(/!important|\binherit\b|\bnone\b|\b0\b/g, "")
        .trim();
      if (literals) failures.push(file + " — " + m[1] + ": " + m[2]);
    }
  }
  if (failures.length) throw Error(failures.join("\n"));
  console.log("CSS: шкала, цвета, радиусы, тени и длительности проверены");
}
