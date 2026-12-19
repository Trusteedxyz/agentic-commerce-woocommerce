/**
 * Ventas atribuidas a agentes (M2, plan F4-MVP paso 2).
 *
 * Contrato de `GET /v1/embed/merchant/sales-by-agent` y
 * `GET /api/v1/stores/:storeId/sales/attributed`. Se calcula en el servidor
 * sobre la definición única `realized_orders_v1`; la SPA y el panel no suman
 * pedidos. Los importes son decimales en texto y NUNCA mezclan monedas: hay una
 * entrada por moneda.
 *
 * Reglas de lo que NO lleva:
 *  · ninguna puntuación, ranking ni «mejor/peor» de agentes;
 *  · `agentRef` es una referencia opaca (hash por tienda): ni id de clave, ni
 *    huella de agente, ni dato personal;
 *  · `displayName` es `null` salvo que exista un nombre REALMENTE verificado.
 *    Hoy no existe ninguno (el nombre de una clave lo escribe quien la crea y
 *    no está verificado); el cliente pinta la etiqueta derivada de la FUENTE.
 *    Punto de extensión: nombre verificado por recibo firmado u OAuth verificado.
 *  · el orden de `byAgent` es de lectura (importe descendente, desempate por
 *    `agentRef`), no un ranking de calidad.
 */
import { z } from "zod";

const DecimalStringSchema = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/, "Decimal as string");

export const SALES_ATTRIBUTION_DEFINITION = "realized_orders_v1" as const;

/**
 * Con qué fuerza se atribuye un pedido a un agente (de más a menos):
 *  · `receipt` — recibo firmado enlazado al pedido por coincidencia exacta de
 *    sesión o token (`linkMethod` defendible; hoy solo pedidos de Shopify).
 *  · `verified_credential` — `acp_orders.agentKeyId`: credencial verificada.
 *  · `store_declared` — `platform_orders.agentId`: lo indica la integración de
 *    la tienda; Trusteed no lo ha verificado.
 *  · `unidentified` — solo existe `platform_orders.agentIdHash`: se sabe que
 *    fue un agente, no cuál. Nunca se presenta como verificado.
 *  · `session` — solo se sabe que el pedido nace de una sesión agéntica.
 */
export const SalesAttributionSourceSchema = z.enum([
  "receipt",
  "verified_credential",
  "store_declared",
  "unidentified",
  "session",
]);

/** Canales por la herramienta que cerró la compra; `unregistered` = sin recibo que lo diga. */
export const SalesAttributionChannelSchema = z.enum([
  "MCP",
  "UCP",
  "ACP",
  "WEBMCP",
  "BROWSER",
  "unregistered",
]);

const OrdersAmountSchema = z.object({
  orders: z.number().int().nonnegative(),
  amount: DecimalStringSchema,
});

export const SalesAttributionAgentSchema = z.object({
  agentRef: z.string().min(1).max(64),
  displayName: z.string().min(1).max(120).nullable(),
  attributionSource: SalesAttributionSourceSchema,
  orders: z.number().int().nonnegative(),
  amount: DecimalStringSchema,
  /** Pedidos de este agente reembolsados en el periodo (aparte de `orders`). */
  refundedOrders: z.number().int().nonnegative(),
});

export const SalesAttributionChannelLineSchema = OrdersAmountSchema.extend({
  channel: SalesAttributionChannelSchema,
});

export const SalesAttributionCurrencySchema = z.object({
  currency: z.string().length(3),
  /** Todos los pedidos realizados de la moneda (agentes y personas). */
  total: OrdersAmountSchema,
  /** Subconjunto hecho por agentes. */
  agents: OrdersAmountSchema,
  byAgent: z.array(SalesAttributionAgentSchema),
  byChannel: z.array(SalesAttributionChannelLineSchema),
  /** Pedidos de agente que no encajan en ninguna línea de `byAgent` (debería ser 0). */
  unattributedAgentOrders: z.number().int().nonnegative(),
});

export const SalesAttributionSchema = z.object({
  /**
   * `false` = no se pudo medir (lectura fallida o tope de filas): `byCurrency`
   * va vacío y NO significa «sin ventas».
   */
  measured: z.boolean(),
  definition: z.literal(SALES_ATTRIBUTION_DEFINITION),
  periodDays: z.number().int().min(1).max(90),
  byCurrency: z.array(SalesAttributionCurrencySchema),
  excluded: z.object({
    /** ¿Se muestran las compras de prueba en esta vista? Nunca: siempre `false`. */
    sandboxShown: z.boolean(),
    /** Pedidos realizados sin importe o moneda medibles: no suman. */
    unknownTotals: z.number().int().nonnegative(),
  }),
  /** `true` = la lectura llegó al tope de filas y el resultado no se publica. */
  truncated: z.boolean(),
});

export type SalesAttributionSource = z.infer<
  typeof SalesAttributionSourceSchema
>;
export type SalesAttributionChannel = z.infer<
  typeof SalesAttributionChannelSchema
>;
export type SalesAttributionAgent = z.infer<typeof SalesAttributionAgentSchema>;
export type SalesAttributionChannelLine = z.infer<
  typeof SalesAttributionChannelLineSchema
>;
export type SalesAttributionCurrency = z.infer<
  typeof SalesAttributionCurrencySchema
>;
export type SalesAttribution = z.infer<typeof SalesAttributionSchema>;
