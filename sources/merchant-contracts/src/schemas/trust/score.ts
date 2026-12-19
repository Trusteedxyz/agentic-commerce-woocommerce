/**
 * Trust score aggregate.
 *
 * Confidence model (levels only; `TIERS` in
 * `apps/api/src/services/trust/trust-score-v41.ts`):
 *   insufficient_data   — no scoreable evidence at all (score null, cap null)
 *   cold_start          — new store, no human history
 *   human_established   — has human sales history, no agent orders
 *   agent_verified_thin — 5..19 agent orders
 *   agent_verified      — ≥20 agent orders + GMV + unique-buyer floors
 *
 * THE CAP IS NOT A FUNCTION OF THE LEVEL. The ceiling a store is held to is the
 * `scoreCap` field of the response, and it depends on the engine and its flags:
 * the discrete v4.1 tiers, the interpolated tiers (`TRUST_SCORE_INTERPOLATED_TIERS`,
 * where `cold_start` can sit anywhere from 55 to 80 depending on order count) and
 * the legacy engine all publish different caps for the same level. Read
 * `scoreCap`; never derive or print a cap from `confidenceLevel`. (A Magento label
 * did, and showed «cap 65» next to a score of 70 out of 70.)
 *
 * NUMERIC DOMAIN — the engine rounds every emitted score/dimension value to ONE
 * DECIMAL (`round1`), so these are NOT integers. An earlier revision of this file
 * declared `.int()` and a non-nullable `scoreCap`, which rejected 100% of real
 * responses; the route that validated it swallowed the failure, so the contract
 * was de-facto disabled. Contract tests:
 *   packages/merchant-contracts/src/__tests__/trust-score-v41-contract.test.ts
 *   apps/api/src/__tests__/contracts/trust-score-v41-schema-contract.test.ts
 */
import { z } from "zod";

export const TrustScoreDimensionSchema = z
  .object({
    // One-decimal rounding, not integers (see NUMERIC DOMAIN above).
    value: z.number().min(0).max(100).nullable(),
    weight: z.number().min(0).max(1),
    recommendations: z.array(z.string()).default([]),
    dataQuality: z.string().optional(),
  })
  .passthrough();

export const TrustScoreBreakdownSchema = z.record(TrustScoreDimensionSchema);

export const TrustOnboardingChecklistStepSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  status: z.enum(["todo", "done"]),
  actionUrl: z.string().url().optional(),
});

export const TrustOnboardingChecklistSchema = z.object({
  steps: z.array(TrustOnboardingChecklistStepSchema),
});

export const ConfidenceLevelSchema = z.enum([
  "cold_start",
  "human_established",
  "agent_verified_thin",
  "agent_verified",
  "insufficient_data",
]);
export type ConfidenceLevel = z.infer<typeof ConfidenceLevelSchema>;

export const EvidenceProfileSchema = z.object({
  humanOrders: z.number().int().min(0),
  agentOrders: z.number().int().min(0),
  storeAgeDays: z.number().int().min(0),
  agenticEvidenceStatus: z.enum([
    "verified",
    "not_yet_observed",
    "not_applicable",
  ]),
});
export type EvidenceProfile = z.infer<typeof EvidenceProfileSchema>;

/**
 * Wilson 95% confidence band around the score. Emitted only
 * when `TRUST_SCORE_STATS_ENABLED` is on AND there is a measurable agentic rate
 * signal; `null`/absent otherwise. `halfWidth` is clamped to [0, 15] by the
 * engine (`CONFIDENCE_INTERVAL_MAX_HALF_WIDTH`).
 */
export const TrustScoreConfidenceIntervalSchema = z.object({
  halfWidth: z.number().min(0).max(15),
  lower: z.number().min(0).max(100),
  upper: z.number().min(0).max(100),
});
export type TrustScoreConfidenceInterval = z.infer<
  typeof TrustScoreConfidenceIntervalSchema
>;

/**
 * v4.1 engine fields shared by the `ready` and `stale` variants.
 *
 * All optional: the aggregate service omits `confidenceInterval` when the stats
 * flag is off, and cached payloads written before v4.1 carry none of them.
 * Declaring them is what stops the (non-passthrough) object from silently
 * DROPPING them from the validated response.
 */
const trustScoreV41Fields = {
  /** `false` ⇒ `insufficient_data`: no component carried real evidence. */
  componentsAreReal: z.boolean().optional(),
  /** Weighted component score BEFORE the external-assurance bonus and the tier cap. */
  scorePre: z.number().min(0).max(100).nullable().optional(),
  /**
   * `scorePre` + external-assurance bonus, BEFORE the tier cap and the final
   * clamp — it can therefore exceed 100 (the bonus adds up to +10 points), which
   * is why no upper bound is declared here. The capped/clamped value is `score`.
   */
  scoreBonus: z.number().min(0).nullable().optional(),
  confidenceInterval: TrustScoreConfidenceIntervalSchema.nullable().optional(),
  /** MUE-142 (H9): present only when the score came from degraded sources. */
  signalIntegrity: z
    .object({
      degraded: z.boolean(),
      enforced: z.boolean(),
      failedSources: z.array(z.string()),
    })
    .optional(),
  /**
   * T3.6 (§8.2) — campos aditivos de las respuestas AUTENTICADAS al comercio
   * (`withMerchantScoreView`). Sin ellos el esquema, que no es passthrough,
   * los descartaría al validar. `null` = no se pudo leer.
   */
  discrepancy_flags: z
    .array(
      z.object({
        type: z.string(),
        severity: z.string(),
        status: z.string(),
        subcomponent: z.string().nullable(),
        opened_at: z.string(),
        grace_period_ends_at: z.string().nullable(),
        penalty_applied: z.number(),
      })
    )
    .nullable()
    .optional(),
  signal_integrity: z
    .object({
      degraded: z.boolean(),
      enforced: z.boolean(),
      failedSources: z.array(z.string()),
    })
    .nullable()
    .optional(),
  recovery: z
    .object({ bonus: z.number(), restoresCap: z.boolean() })
    .nullable()
    .optional(),
  components_are_real: z.boolean().nullable().optional(),
  calculated_at: z.string().nullable().optional(),
  /** T3.7b — qué falta para el siguiente nivel; `null` = no hay o no se pudo leer. */
  next_level: z
    .object({
      level: z.string(),
      missing: z.array(
        z.object({ kind: z.string(), have: z.number(), need: z.number() })
      ),
    })
    .nullable()
    .optional(),
  /** T3.7c — aviso de suspensión en curso (motor v4.1); `null` = ninguno. */
  suspension_warning: z
    .object({
      warnedAt: z.string(),
      threshold: z.number(),
      engine: z.literal("v4.1"),
      deadline: z.string(),
    })
    .nullable()
    .optional(),
  /** Sólo con `TRUST_SCORE_PROVENANCE_MODE=observe`. */
  provenance_shadow: z
    .object({
      score: z.number().nullable(),
      confidenceLevel: z.string(),
      attestedHumanOrders: z.number(),
      attestedAgentOrders: z.number(),
    })
    .optional(),
} as const;

export const TrustScoreReadySchema = z.object({
  status: z.literal("ready"),
  score: z.number().min(0).max(100).nullable(),
  breakdown: TrustScoreBreakdownSchema,
  computedAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  confidenceLevel: ConfidenceLevelSchema,
  evidenceProfile: EvidenceProfileSchema,
  /** `null` in the `insufficient_data` state (the engine emits `cap: null`). */
  scoreCap: z.number().min(0).max(100).nullable(),
  nextMilestone: z.string().nullable(),
  ...trustScoreV41Fields,
});

export const TrustScorePendingSchema = z.object({
  status: z.literal("pending"),
  checklist: TrustOnboardingChecklistSchema,
});

export const TrustScoreStaleSchema = z.object({
  status: z.literal("stale"),
  score: z.number().min(0).max(100).nullable(),
  breakdown: TrustScoreBreakdownSchema,
  computedAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  confidenceLevel: ConfidenceLevelSchema,
  evidenceProfile: EvidenceProfileSchema,
  /** `null` in the `insufficient_data` state (the engine emits `cap: null`). */
  scoreCap: z.number().min(0).max(100).nullable(),
  nextMilestone: z.string().nullable(),
  ...trustScoreV41Fields,
});

export const TrustScoreResponseSchema = z.discriminatedUnion("status", [
  TrustScoreReadySchema,
  TrustScorePendingSchema,
  TrustScoreStaleSchema,
]);
