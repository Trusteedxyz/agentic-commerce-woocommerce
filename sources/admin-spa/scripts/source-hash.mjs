/**
 * Huella del FUENTE que produce `admin-spa.js`.
 *
 * El build incrusta esta huella en el bundle (`vite.config.ts`). Quien tenga el
 * fuente puede recalcularla: si no coincide con la del bundle, ese bundle NO es
 * el que sale de este fuente.
 *
 * Por qué una huella de contenido y no fechas: en CI la fecha de un fichero es
 * la del checkout, y la fecha del último commit no ve el otro paquete que el
 * bundle lleva dentro (`merchant-contracts`, que se inyecta compilado). Lo que
 * entra en la huella es exactamente lo que entra en el bundle desde este repo:
 *
 *   - `admin-spa/src/**` salvo tests (`__tests__/`, `*.test.*`, `src/test/`,
 *     `test-setup.ts`): un test nuevo no cambia el bundle.
 *   - La configuración de build de la SPA (package.json, vite, tailwind,
 *     postcss).
 *   - `packages/merchant-contracts/src/**` salvo tests, y su package.json y
 *     tsup.config.ts.
 *
 * Queda FUERA, a propósito, el lockfile: cambia con cualquier dependencia de
 * cualquier paquete y convertiría el gate en ruido. Un cambio de versión de
 * React o Zod no lo detecta este gate.
 *
 * JavaScript plano, sin dependencias: lo importa vite.config.ts al construir y
 * lo ejecuta Node en CI sin compilar nada.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
export const SPA_DIR = join(AQUI, "..");
export const REPO_DIR = join(SPA_DIR, "..", "..", "..", "..");
// El fuente publicado coloca `merchant-contracts` junto a `admin-spa`; en el
// monorepo vive en `packages/merchant-contracts`.
const CONTRACTS_DIR = existsSync(
  join(REPO_DIR, "packages", "merchant-contracts")
)
  ? join(REPO_DIR, "packages", "merchant-contracts")
  : join(SPA_DIR, "..", "merchant-contracts");

/** El marcador que se busca dentro del bundle. */
export const MARCADOR = "amcp-spa-src-sha256:";

function esTest(ruta) {
  const partes = ruta.split(sep);
  return (
    partes.includes("__tests__") ||
    /\.(test|spec)\.[cm]?[jt]sx?$/.test(ruta) ||
    ruta.endsWith(`${sep}test-setup.ts`)
  );
}

function listar(dir, excluirDir = () => false) {
  const salida = [];
  const recorrer = (d) => {
    for (const nombre of readdirSync(d).sort()) {
      const ruta = join(d, nombre);
      if (statSync(ruta).isDirectory()) {
        if (!excluirDir(ruta)) recorrer(ruta);
      } else if (!esTest(ruta)) {
        salida.push(ruta);
      }
    }
  };
  recorrer(dir);
  return salida;
}

/** Los ficheros que entran en la huella, en orden estable. */
export function ficherosDeLaHuella(opts = {}) {
  const spa = opts.spaDir ?? SPA_DIR;
  const contracts = opts.contractsDir ?? CONTRACTS_DIR;
  const spaTestDir = join(spa, "src", "test");
  const existentes = (lista) =>
    lista.filter((f) => {
      try {
        return statSync(f).isFile();
      } catch {
        return false;
      }
    });
  return [
    ...listar(join(spa, "src"), (d) => d === spaTestDir),
    ...existentes(
      [
        "package.json",
        "vite.config.ts",
        "tailwind.config.js",
        "postcss.config.js",
      ].map((f) => join(spa, f))
    ),
    ...listar(join(contracts, "src")),
    ...existentes(
      ["package.json", "tsup.config.ts"].map((f) => join(contracts, f))
    ),
  ];
}

/**
 * sha256 de los ficheros: ruta + contenido de cada uno, en orden. La ruta entra
 * para que mover un fichero también cambie la huella, pero es relativa a la
 * carpeta de su paquete (`spa/…`, `contracts/…`): no depende de dónde esté el
 * fuente en disco.
 */
export function huellaDelFuente(opts = {}) {
  const spa = opts.spaDir ?? SPA_DIR;
  const contracts = opts.contractsDir ?? CONTRACTS_DIR;
  const etiqueta = (f) => {
    const enSpa = !relative(spa, f).startsWith("..");
    const rel = relative(enSpa ? spa : contracts, f)
      .split(sep)
      .join("/");
    return `${enSpa ? "spa" : "contracts"}/${rel}`;
  };
  const h = createHash("sha256");
  for (const f of ficherosDeLaHuella(opts)) {
    h.update(etiqueta(f));
    h.update("\0");
    h.update(readFileSync(f));
    h.update("\0");
  }
  return h.digest("hex");
}
