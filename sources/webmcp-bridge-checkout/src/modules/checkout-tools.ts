/**
 * Tools WebMCP de la página de pago de WooCommerce / Magento / PrestaShop.
 * Cada tool hace POST al endpoint del plugin, que marca la sesión como agéntica
 * en el servidor. No importa el polyfill: lo detecta por su marca y registra con su firma posicional.
 */

import { getToolManager, toolManagerForm } from "../register-w3c.js";

export type CheckoutPlatform = "woocommerce" | "magento" | "prestashop";

export interface CheckoutToolsConfig {
  endpoint: string;
  nonce: string;
  nonceHeader: string;
  platform: CheckoutPlatform;
  extraHeaders?: Readonly<Record<string, string>>;
}

export interface CheckoutTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  outputSchema: Record<string, unknown>;
  annotations: { readOnlyHint?: boolean; consequentialHint?: boolean };
  execute(args: unknown, opts?: { signal?: AbortSignal }): Promise<unknown>;
}

const PLATFORMS: readonly string[] = ["woocommerce", "magento", "prestashop"];

export const OUTPUT_SCHEMA = { type: "object" };

const UPDATE_SCHEMA = {
  type: "object",
  properties: {
    checkout: {
      type: "object",
      properties: {
        buyer: {
          type: "object",
          properties: { email: { type: "string" } },
        },
        fulfillment: {
          type: "object",
          properties: {
            address: {
              type: "object",
              properties: {
                address1: { type: "string" },
                city: { type: "string" },
                postal_code: { type: "string" },
                country_code: { type: "string" },
              },
            },
            method_id: { type: "string" },
          },
        },
      },
    },
  },
  required: ["checkout"],
};

const EMPTY_SCHEMA = { type: "object", properties: {} };

// Cabeceras extra sin poder pisar el nonce ni el content-type.
function buildHeaders(cfg: CheckoutToolsConfig): Record<string, string> {
  const reserved = new Set([cfg.nonceHeader.toLowerCase(), "content-type"]);
  const extra = Object.entries(cfg.extraHeaders ?? {}).filter(
    ([k, v]) => typeof v === "string" && !reserved.has(k.toLowerCase())
  );
  return {
    ...Object.fromEntries(extra),
    "Content-Type": "application/json",
    [cfg.nonceHeader]: cfg.nonce,
  };
}

function parseArgs(args: unknown): unknown {
  return typeof args === "string" ? JSON.parse(args) : (args ?? {});
}

export function createCheckoutTools(
  cfg: CheckoutToolsConfig,
  fetchImpl: typeof fetch = (...a) => fetch(...a)
): CheckoutTool[] {
  const call =
    (tool: string) =>
    async (args: unknown, opts?: { signal?: AbortSignal }) => {
      const res = await fetchImpl(cfg.endpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: buildHeaders(cfg),
        body: JSON.stringify({ tool, arguments: parseArgs(args) }),
        signal: opts?.signal,
      });
      return res.json();
    };
  return [
    {
      name: "get_checkout",
      description:
        "Read the current checkout: items, totals, buyer, fulfillment.",
      inputSchema: EMPTY_SCHEMA,
      outputSchema: OUTPUT_SCHEMA,
      annotations: { readOnlyHint: true },
      execute: call("get_checkout"),
    },
    {
      name: "update_checkout",
      description:
        "Update buyer email, shipping address or shipping method of the checkout.",
      inputSchema: UPDATE_SCHEMA,
      outputSchema: OUTPUT_SCHEMA,
      annotations: { consequentialHint: true },
      execute: call("update_checkout"),
    },
    {
      name: "complete_checkout",
      description:
        "Ask to complete the checkout. It does not place the order: the buyer must confirm on the page.",
      inputSchema: EMPTY_SCHEMA,
      outputSchema: OUTPUT_SCHEMA,
      annotations: { consequentialHint: true },
      execute: call("complete_checkout"),
    },
  ];
}

interface ModelContextLike {
  registerTool(tool: unknown, opts?: { signal?: AbortSignal }): unknown;
}

/** Host nativo: `window.toolManager` si existe; si no, `modelContext` con `registerTool` (document, luego navigator). */
export function hasNativeHost(): boolean {
  return !!getToolManager() || !!modelContextHost();
}

function modelContextHost(): ModelContextLike | undefined {
  const mc =
    (document as unknown as { modelContext?: ModelContextLike }).modelContext ??
    (navigator as unknown as { modelContext?: ModelContextLike }).modelContext;
  return typeof mc?.registerTool === "function" ? mc : undefined;
}

/** Registra tools en el host nativo, si lo hay. */
export function registerPageTools(
  tools: readonly CheckoutTool[],
  signal: AbortSignal
): void {
  const tm = getToolManager();
  const mc = tm ? undefined : modelContextHost();
  if (!tm && !mc) return;
  for (const t of tools) {
    const { execute, ...def } = t;
    const wrapped = {
      ...def,
      execute: (args: unknown, o?: { signal?: AbortSignal }) =>
        execute(args, o),
    };
    // Un throw síncrono (p. ej. nombre duplicado) no debe cortar el resto.
    try {
      Promise.resolve(
        tm
          ? tm.registerTool(toolManagerForm(wrapped), { signal })
          : mc!.registerTool(wrapped, { signal })
      ).catch(() => undefined);
    } catch {
      /* ignorado a propósito */
    }
  }
}

const POLYFILL_BRAND = "__webmcpBridgePolyfill__";

interface PolyfillHost {
  listTools(): Array<{ name: string }>;
  registerTool(
    name: string,
    description: string,
    inputSchema: object | undefined,
    callback: (args: unknown, o?: { signal?: AbortSignal }) => unknown,
    options?: { annotations?: object; outputSchema?: object }
  ): unknown;
  unregisterTool(name: string): void;
}

const hostContext = (): unknown =>
  (document as unknown as { modelContext?: unknown }).modelContext ??
  (navigator as unknown as { modelContext?: unknown }).modelContext;

/**
 * Registra en el polyfill del puente (firma posicional, a diferencia del host nativo, que recibe un objeto).
 * Sin duplicar por `listTools` y retirando las tools al abortar.
 */
function registerOnPolyfill(
  ctx: PolyfillHost,
  tools: readonly CheckoutTool[],
  signal: AbortSignal
): void {
  const present = new Set(ctx.listTools().map((t) => t.name));
  const mine = tools.filter((x) => !present.has(x.name));
  for (const t of mine) {
    try {
      ctx.registerTool(
        t.name,
        t.description,
        t.inputSchema,
        (args, o) => t.execute(args, o),
        { annotations: t.annotations, outputSchema: t.outputSchema }
      );
    } catch {
      /* una tool que falla no corta el resto */
    }
  }
  // Solo lo que registró este montaje: lo que ya estaba es de otro.
  signal.addEventListener("abort", () => {
    for (const t of mine) {
      try {
        ctx.unregisterTool(t.name);
      } catch {
        /* ignorado a propósito */
      }
    }
  });
}

/** true si había host (nativo o polyfill) y se registró; false si todavía no hay ninguno. */
export function registerOnHost(
  tools: readonly CheckoutTool[],
  signal: AbortSignal
): boolean {
  const ctx = hostContext();
  // toolManager gana: es lo que ve el agente del navegador (el polyfill es solo de página).
  if (
    !getToolManager() &&
    ctx &&
    (ctx as Record<string, unknown>)[POLYFILL_BRAND] === true
  ) {
    registerOnPolyfill(ctx as PolyfillHost, tools, signal);
    return true;
  }
  // Un modelContext sin registerTool no es host: se sigue esperando.
  if (!hasNativeHost()) return false;
  registerPageTools(tools, signal);
  return true;
}

const WAIT_STEP_MS = 100;
const WAIT_MAX_MS = 5000;

/**
 * Registra ya si hay host; si no, espera (≤5 s, cada 100 ms) a que lo publique el puente
 * de la CDN, que carga aparte. Al abortar o agotarse el límite no queda ningún temporizador.
 */
export function registerWhenHost(
  tools: readonly CheckoutTool[],
  signal: AbortSignal
): void {
  if (registerOnHost(tools, signal)) return;
  let waited = 0;
  const timer = setInterval(() => {
    waited += WAIT_STEP_MS;
    if (registerOnHost(tools, signal)) {
      clearInterval(timer);
    } else if (waited >= WAIT_MAX_MS) {
      clearInterval(timer);
      // Sin datos de la tienda ni del comprador: solo que no hubo host.
      console.warn(
        "[webmcp-bridge] no WebMCP host appeared within 5 s — page tools were not registered."
      );
    }
  }, WAIT_STEP_MS);
  signal.addEventListener("abort", () => clearInterval(timer));
}

export function mountCheckoutTools(cfg: CheckoutToolsConfig): {
  unregister(): void;
} {
  if (!PLATFORMS.includes(cfg.platform)) {
    throw new TypeError(
      `checkout-tools: plataforma no soportada: ${String(cfg.platform)}`
    );
  }
  const controller = new AbortController();
  registerWhenHost(createCheckoutTools(cfg), controller.signal);
  return { unregister: () => controller.abort() };
}
