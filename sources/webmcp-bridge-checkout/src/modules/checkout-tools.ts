/**
 * Tools WebMCP de la página de pago de WooCommerce / Magento / PrestaShop.
 * Cada tool hace POST al endpoint del plugin, que marca la sesión como agéntica
 * en el servidor. Módulo independiente: no usa el polyfill ni BRIDGE_TOOL_NAMES.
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

export function mountCheckoutTools(cfg: CheckoutToolsConfig): {
  unregister(): void;
} {
  if (!PLATFORMS.includes(cfg.platform)) {
    throw new TypeError(
      `checkout-tools: plataforma no soportada: ${String(cfg.platform)}`
    );
  }
  const controller = new AbortController();
  registerPageTools(createCheckoutTools(cfg), controller.signal);
  return { unregister: () => controller.abort() };
}
