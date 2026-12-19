/**
 * MerchantOrder cross-platform projection.
 *
 * Projection schema, NOT a Prisma model. Aggregator unifies PlatformOrder
 * AcpOrder + future platforms in API layer.
 *
 * Cursor pagination cross-table: `base64(JSON({platformCursor, acpCursor}))`.
 */
import { z } from "zod";

// All platforms that can appear in the orders aggregator (and future ones).
// TrustReceiptByOrderPlatformSchema (SHOPIFY|WOO|ACP) is kept separate — it is
// narrower and used only for trust-receipt queries.
export const MerchantOrderPlatformSchema = z.enum([
  "SHOPIFY",
  "WOO",
  "ACP",
  "MAGENTO",
  "PRESTASHOP",
  "ODOO",
  "WIX",
]);

export const MerchantOrderStatusSchema = z.enum([
  "created",
  "updated",
  "paid",
  "fulfilled",
  "cancelled",
  "refunded",
  "completed",
]);

export const MoneySchema = z.object({
  amount: z.string().regex(/^-?\d+(\.\d+)?$/, "Decimal as string"),
  currency: z.string().length(3),
});

export const MerchantOrderSchema = z.object({
  id: z.string().min(1),
  platform: MerchantOrderPlatformSchema,
  externalOrderId: z.string().min(1),
  status: MerchantOrderStatusSchema,
  total: MoneySchema,
  agentId: z.string().nullable(),
  paymentRail: z.string().nullable(),
  storeId: z.string().min(1),
  createdAt: z.string().datetime(),
  receiptUri: z.string().url().nullish(),
  // Compras de agente (`platform: "ACP"`, 2026-10-10). Opcionales: una API
  // anterior no los manda y una SPA anterior los ignora.
  /** `false` cuando el total no se pudo leer: el importe no es una medida. */
  totalKnown: z.boolean().optional(),
  /** Protocolo por el que llegó la compra: MCP, UCP, ACP, WEBMCP, BROWSER. */
  channel: z.string().nullish(),
  /** Quién compró. Sólo lo manda una compra de agente. */
  buyer: z
    .object({
      // `external_agent_suspected`: pista de la ingesta (no verificada) de que
      // un pedido de plataforma lo hizo un agente que no pasó por Trusteed.
      kind: z.enum(["agent", "external_agent_suspected"]),
      client: z.string().nullable(),
      verified: z.boolean(),
    })
    .optional(),
  /** Trust Receipt de la compra, para abrirlo desde el panel. */
  receiptId: z.string().nullish(),
  /**
   * id de la operación (sesión de checkout) cuyo expediente se puede
   * abrir. Solo lo manda un servidor con el expediente activado; ausente = la
   * SPA no ofrece el enlace.
   */
  operationId: z.string().nullish(),
});

export const PlatformOrderEventSchema = z.object({
  id: z.string().min(1),
  platformOrderId: z.string().min(1),
  type: z.string().min(1),
  payload: z.record(z.unknown()).default({}),
  createdAt: z.string().datetime(),
});

export const MerchantOrderDetailSchema = MerchantOrderSchema.extend({
  events: z.array(PlatformOrderEventSchema).default([]),
});

export const MerchantOrdersListQuerySchema = z.object({
  platform: MerchantOrderPlatformSchema.optional(),
  status: MerchantOrderStatusSchema.optional(),
  agentId: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  search: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(50),
});

export const MerchantOrdersListResponseSchema = z.object({
  items: z.array(MerchantOrderSchema),
  nextCursor: z.string().nullable(),
});

interface AgentSaleInput {
  readonly platform: string;
  readonly status: string;
  readonly agentId: string | null;
  readonly buyer?: { readonly kind: string } | null | undefined;
}

/** ¿Lo hizo un agente? Una fila `ACP` (tabla `acp_orders`) lo es siempre. */
export function isAgentPurchase(o: AgentSaleInput): boolean {
  return (
    o.platform === "ACP" || o.buyer?.kind === "agent" || o.agentId !== null
  );
}

/** Estados de `acp_orders` que NO son venta: sin confirmar o cancelado. */
const ACP_NOT_SALE = new Set(["created", "updated", "cancelled"]);

/**
 * Definición ÚNICA de «venta de agente». Una fila `ACP` (tabla `acp_orders`)
 * sólo es venta en los estados que Ventas IA da por venta
 * (completed/paid/fulfilled/refunded); `created` (p. ej.
 * PENDING_EXTERNAL_CONFIRMATION), `updated` y `cancelled` no. Un pedido de
 * PLATAFORMA (Woo, Shopify…) conserva su criterio de siempre: `created` cuenta
 * (transferencia, contra reembolso, pago por autorizar) y sólo `cancelled` no.
 * La usan el servidor (resumen) y la SPA (Inicio).
 */
export function isAgentSale(o: AgentSaleInput): boolean {
  if (!isAgentPurchase(o)) return false;
  if (o.platform === "ACP") return !ACP_NOT_SALE.has(o.status);
  return o.status !== "cancelled";
}

/**
 * Compra de agente en `acp_orders` pendiente de confirmar (`created` o
 * `updated`): no consta como venta, pero tampoco se afirma que no hubo cobro.
 */
export function isAgentPending(o: AgentSaleInput): boolean {
  return (
    o.platform === "ACP" && (o.status === "created" || o.status === "updated")
  );
}
