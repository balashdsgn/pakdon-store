import { createRequire } from "node:module";
import { readFile, readdir, writeFile } from "node:fs/promises";
const local = createRequire(import.meta.url);
const cli = createRequire(local.resolve("@svgr/cli/package.json"));
const { transform } = cli("@svgr/core");
const jsx = cli("@svgr/plugin-jsx");
const svgo = cli("@svgr/plugin-svgo");
const files = (await readdir("public/images/icons"))
  .filter((file) => file.endsWith(".svg"))
  .sort();
const components = [],
  names = [];
for (const file of files) {
  const name = file.slice(0, -4),
    component =
      "Icon" +
      name
        .split("-")
        .map((s) => s[0].toUpperCase() + s.slice(1))
        .join("");
  let source = (await readFile("public/images/icons/" + file, "utf8")).replace(
    /\s(?:overflow|preserveAspectRatio|style)="[^"]*"/g,
    "",
  );
  if (name !== "chat" && name !== "yandex")
    source = source.replace(
      /(stroke|fill)="(?!none|url\()[^"]+"/g,
      '$1="currentColor"',
    );
  const code = await transform(
    source,
    {
      plugins: [svgo, jsx],
      typescript: true,
      dimensions: false,
      jsxRuntime: "automatic",
      svgoConfig: {
        plugins: [
          {
            name: "preset-default",
            params: { overrides: { removeViewBox: false } },
          },
        ],
      },
    },
    { componentName: component },
  );
  components.push(
    code
      .replace(/^import[^\n]*\n/gm, "")
      .replace(/export default [^;]*;?/g, ""),
  );
  names.push(JSON.stringify(name) + ":" + component);
}
await writeFile(
  "src/components/ui/FigmaIcons.tsx",
  '// Generated from public/images/icons with SVGR. Run node scripts/build-icons.mjs after changing an export.\nimport type {SVGProps} from "react";\n' +
    components.join("\n") +
    "\nexport const figmaIcons={" +
    names.join(",") +
    "} as const;\n",
);
