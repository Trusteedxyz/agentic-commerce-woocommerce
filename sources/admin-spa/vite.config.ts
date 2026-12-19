import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// @ts-ignore — módulo JavaScript plano sin tipos, compartido con el gate de CI.
import { huellaDelFuente, MARCADOR } from "./scripts/source-hash.mjs";

const stableFilename = process.env.EMBED_STABLE_FILENAME === "1";
// When building to an external module directory (e.g. PS views/js/) that
// contains static files not owned by this build (trusteed-init.js), set
// EMBED_KEEP_OUTDIR=1 to skip emptying the output directory so those files
// are preserved. The default build into ../assets/admin-spa is always clean.
const keepOutDir = process.env.EMBED_KEEP_OUTDIR === "1";
// B2 (WP.org): solo el build de WordPress usa React del core (handles react,
// react-dom, react-jsx-runtime). PrestaShop/Magento/Odoo no tienen wp.React:
// su bundle tiene que seguir llevándolo dentro. `react-dom/client` no es un
// handle de WP, pero el global ReactDOM de WP 6.2+ expone createRoot.
const wpExternals = process.env.WP_EXTERNALS === "1";
const WP_GLOBALS: Record<string, string> = {
  react: "React",
  "react-dom": "ReactDOM",
  "react-dom/client": "ReactDOM",
  "react/jsx-runtime": "ReactJSXRuntime",
  "@wordpress/i18n": "wp.i18n",
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // La huella del fuente, incrustada en el bundle: quien recalcule la huella
  // con `scripts/source-hash.mjs` puede comprobar que el bundle sale de este fuente.
  define: {
    __AMCP_SPA_SOURCE_MARK__: JSON.stringify(
      `${MARCADOR as string}${huellaDelFuente() as string}`
    ),
  },
  build: {
    target: "es2020",
    outDir: "../assets/admin-spa",
    emptyOutDir: !keepOutDir,
    manifest: true,
    rollupOptions: {
      input: "src/main.tsx",
      ...(wpExternals ? { external: Object.keys(WP_GLOBALS) } : {}),
      output: {
        format: "iife",
        ...(wpExternals ? { globals: WP_GLOBALS } : {}),
        entryFileNames: stableFilename
          ? "admin-spa.js"
          : "amcp-admin-[hash].js",
        assetFileNames: stableFilename
          ? "admin-spa[extname]"
          : "amcp-admin-[hash][extname]",
        // IIFE does not support code splitting — disable chunking
        manualChunks: undefined,
        inlineDynamicImports: true,
      },
    },
  },
  css: {
    postcss: "./postcss.config.js",
  },
});
