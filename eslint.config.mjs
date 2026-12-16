import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next, plus project folders that
  // are not part of the app: archived legacy site, handoff notes, verifier
  // harness/reports, the local npm cache and build output.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Project-specific ignores:
    "node_modules/**",
    ".npm-cache/**",
    ".handoff/**",
    ".test-out/**",
    "legacy-static/**",
    "public/**",
  ]),
]);

export default eslintConfig;
