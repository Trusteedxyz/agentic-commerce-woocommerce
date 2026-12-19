/**
 * Trust Overview composer.
 *
 * Endpoint: GET /v1/trust/overview
 *
 * Server-side composer that returns score + recent receipts + keys status +
 * compliance summary in a single call. consumed by the Trust Center home
 * page (Shopify Admin embed + WP SPA + portal) to avoid 4 parallel client calls.
 *
 * Cache 60s reusing TrustScoreCache + Redis.
 */
import { z } from "zod";
import {
  TrustScoreReadySchema,
  TrustScorePendingSchema,
  TrustScoreStaleSchema,
} from "./score.js";
import { TrustReceiptSchema } from "./receipt.js";
import { KeysStatusSchema } from "./key-rotation.js";
import { ComplianceSummarySchema } from "./compliance.js";

const TrustScoreComponentsSchema = z.object({
  catalog_completeness: z.number().min(0).max(1),
  catalog_freshness: z.number().min(0).max(1),
  price_accuracy: z.number().min(0).max(1),
  availability_accuracy: z.number().min(0).max(1),
  policy_coverage: z.number().min(0).max(1),
  checkout_success_rate: z.number().min(0).max(1),
  fulfillment_rate: z.number().min(0).max(1),
  dispute_rate: z.number().min(0).max(1),
  agent_satisfaction_rate: z.number().min(0).max(1),
  response_latency: z.number().min(0).max(1),
  review_sentiment: z.number().min(0).max(1),
  data_consistency: z.number().min(0).max(1),
});

/**
 * Auto-measured reliability signals.
 *
 * Raw store-level rates that feed `merchantReliabilityBase`. Surfaced so the
 * Trust Center UI can render the "On-time shipping" / "Few disputes & refunds"
 * factors with their REAL measured state instead of a hardcoded "pending"
 * placeholder. `null` = no data yet (factor genuinely pending). 0..1 fraction.
 */
const ReliabilitySignalsSchema = z.object({
  fulfillmentOnTimeRate: z.number().min(0).max(1).nullable(),
  disputeRate: z.number().min(0).max(1).nullable(),
});

/**
 * Estado REAL de una política del comercio (devoluciones, envío, cancelación).
 *
 * Tres estados, y el tercero es el que impide mentir: `declared` (hay política,
 * `source` dice de dónde), `missing` (hemos podido mirar y no hay) y
 * `unverified` (NO hemos podido mirar: sin permiso, sin credenciales, error).
 * Un panel que pinta ✅ o ❌ sin saberlo miente.
 */
export const PolicyCheckSchema = z.object({
  status: z.enum(["declared", "missing", "unverified"]),
  source: z
    .enum(["return_rules", "edit_rules", "legal_policy", "merchant_config"])
    .nullable(),
  reason: z
    .enum([
      "scope_missing",
      "read_failed",
      "no_credentials",
      "token_unusable",
      "platform_unsupported",
    ])
    .optional(),
  windowDays: z.number().int().nullable().optional(),
  windowMinutes: z.number().int().nullable().optional(),
  /** `false` = la política declarada es «no se aceptan». Sigue siendo declarada. */
  accepts: z.boolean().nullable().optional(),
});

export const StorePolicyStateSchema = z.object({
  returns: PolicyCheckSchema,
  shipping: PolicyCheckSchema,
  cancellation: PolicyCheckSchema,
  live: z.enum(["ok", "partial", "unavailable", "not_supported"]),
  /** Cuándo se hizo la lectura en vivo de la plataforma. */
  readAt: z.string().datetime(),
});

export const TrustOverviewSchema = z.object({
  score: z.discriminatedUnion("status", [
    TrustScoreReadySchema,
    TrustScorePendingSchema,
    TrustScoreStaleSchema,
  ]),
  recentReceipts: z.array(TrustReceiptSchema).max(5),
  keysStatus: KeysStatusSchema.nullable(),
  complianceSummary: ComplianceSummarySchema,
  components: TrustScoreComponentsSchema.nullable().optional(),
  componentsAreReal: z.boolean().optional(),
  reliabilitySignals: ReliabilitySignalsSchema.optional(),
  /**
   * Estado real de las políticas, leído en este momento. Ausente = no se pudo
   * resolver (la tienda no se encontró): el cliente NO debe pintar ✅ ni ❌.
   */
  policies: StorePolicyStateSchema.optional(),
  computedAt: z.string().datetime(),
});

/**
 * Trust receipts by-order lookup.
 *
 * Endpoint: GET /v1/trust/receipts/by-order/:orderId?platform=...
 *
 * Resolves MerchantOrder.receiptUri. Lookup PlatformOrder/AcpOrder
 * metadata.callId, find TrustReceipt by callId.
 *
 * Returns 404 with reason='no_agent_attribution' when order has no agent.
 */
export const TrustReceiptByOrderPlatformSchema = z.enum([
  "SHOPIFY",
  "WOO",
  "ACP",
]);

export const TrustReceiptByOrderQuerySchema = z.object({
  platform: TrustReceiptByOrderPlatformSchema,
});

export const TrustReceiptByOrderAvailableSchema = z.object({
  status: z.literal("available"),
  receipt: TrustReceiptSchema,
});

export const TrustReceiptByOrderNotFoundSchema = z.object({
  status: z.literal("not-found"),
  reason: z.enum([
    "no_agent_attribution",
    "order_not_found",
    "receipt_not_yet_generated",
  ]),
});

export const TrustReceiptByOrderResponseSchema = z.discriminatedUnion(
  "status",
  [TrustReceiptByOrderAvailableSchema, TrustReceiptByOrderNotFoundSchema]
);

/**
 * Alias. The contract names this `TrustReceiptByOrderSchema`;
 * the canonical export is `TrustReceiptByOrderResponseSchema`. This alias keeps
 * both names in sync for spec compliance without forking the definition.
 */
export const TrustReceiptByOrderSchema = TrustReceiptByOrderResponseSchema;
export type TrustReceiptByOrder = z.infer<typeof TrustReceiptByOrderSchema>;
