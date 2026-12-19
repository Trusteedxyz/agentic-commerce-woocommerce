import { defineConfig } from "tsup";

/**
 * Dual ESM + CJS build.
 *
 * Emits, for every entry below:
 *   - dist/<name>.js   (ESM, `import` condition)
 *   - dist/<name>.cjs  (CJS, `require` condition)
 *   - dist/<name>.d.ts (+ .d.cts) type declarations
 *
 * Entry points mirror the subpath `exports` map in package.json so each public
 * surface (root, schemas, schemas/trust, schemas/merchant, dto, http) resolves
 * under both module systems.
 */
export default defineConfig({
  entry: {
    index: "src/index.ts",
    "schemas/index": "src/schemas/index.ts",
    "schemas/trust/index": "src/schemas/trust/index.ts",
    "schemas/merchant/index": "src/schemas/merchant/index.ts",
    "dto/index": "src/dto/index.ts",
    "http/index": "src/http/index.ts",
  },
  format: ["esm", "cjs"],
  // Build-only tsconfig disables `composite` (which requires explicit file
  // lists incompatible with tsup's dts entry resolution).
  tsconfig: "tsconfig.build.json",
  dts: true,
  sourcemap: true,
  clean: true,
  outDir: "dist",
  target: "es2022",
  // zod is a runtime peer/dependency — never inline it into the bundle.
  external: ["zod"],
  treeshake: true,
});
