import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";
export default defineConfig([
  ...next,
  ...typescript,
  { rules: { "react-hooks/set-state-in-effect": "off" } },
  globalIgnores([".next/**", "public/**", "docs/**", "next-env.d.ts"]),
]);
