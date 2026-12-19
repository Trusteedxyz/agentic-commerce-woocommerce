// Build of the checkout-tools bundle shipped in assets/js/checkout-tools.iife.js.
// Same esbuild options the Trusteed monorepo uses. The file shipped in the plugin
// is the FIRST line of the minified output (the sourceMappingURL comment is dropped).
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(root, "dist");
mkdirSync(dist, { recursive: true });
const min = resolve(dist, "checkout-tools.iife.min.js");

await build({
  entryPoints: [resolve(root, "src", "iife-entry-checkout.ts")],
  bundle: true,
  platform: "browser",
  target: ["es2018"],
  format: "iife",
  globalName: "TrusteedCheckoutTools",
  legalComments: "none",
  logLevel: "info",
  footer: { js: "" },
  outfile: min,
  sourcemap: true,
  minify: true,
});

const firstLine = readFileSync(min, "utf8").split("\n")[0];
writeFileSync(resolve(dist, "checkout-tools.iife.js"), firstLine + "\n");
