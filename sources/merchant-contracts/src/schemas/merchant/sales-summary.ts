/**
 * Resumen de ventas por agentes frente al total (plan 2026-10-17, G1).
 *
 * Se calcula en el servidor: la SPA no debe sumar páginas de pedidos. Los
 * importes son decimales en texto, como `MoneySchema`, y NUNCA mezclan
 * monedas: hay una entrada por moneda. No forma parte de
 * `AgentReadinessSnapshot`.
 */
import { z } from "zod";

const DecimalStringSchema = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/, "Decimal as string");

export const SalesSummaryCurrencySchema = z.object({
  currency: z.string().length(3),
  agentAmount: DecimalStringSchema,
  agentOrders: z.number().int().nonnegative(),
  totalAmount: DecimalStringSchema,
  totalOrders: z.number().int().nonnegative(),
});

export const SalesSummaryPendingSchema = z.object({
  /** Órdenes de agente pendientes de confirmar (no cuentan como venta). */
  orders: z.number().int().nonnegative(),
  /** Importe por moneda, sólo de las que tienen total legible. */
  byCurrency: z.array(
    z.object({ currency: z.string().length(3), amount: DecimalStringSchema })
  ),
});

export const SalesSummarySchema = z.object({
  periodDays: z.number().int().min(1).max(90),
  byCurrency: z.array(SalesSummaryCurrencySchema),
  /** Pedidos sin importe medible (moneda `XXX` o total desconocido): no suman. */
  excludedUnknownTotals: z.number().int().nonnegative(),
  /**
   * `true` si alguna lectura llegó al tope de filas: se pierden los pedidos más
   * antiguos del periodo y la comparación agente/total queda sesgada.
   */
  truncated: z.boolean(),
  /** Aditivo (2026-11-30): ausente en servidores anteriores. */
  agentPending: SalesSummaryPendingSchema.optional(),
  /**
   * Aditivo (M1a, REALIZED_ORDERS_UNIFIED_ENABLED): pedidos reembolsados del
   * periodo, aparte de las ventas. Ausente = servidor anterior o bandera apagada.
   */
  refundedOrders: z.number().int().nonnegative().optional(),
  /**
   * Aditivo (M1a): `false` = no se pudo medir (lectura fallida o tope de filas);
   * `byCurrency` va vacío y NO significa «sin ventas». Ausente = como siempre.
   */
  measured: z.boolean().optional(),
});

export type SalesSummaryCurrency = z.infer<typeof SalesSummaryCurrencySchema>;
export type SalesSummaryPending = z.infer<typeof SalesSummaryPendingSchema>;
export type SalesSummary = z.infer<typeof SalesSummarySchema>;
