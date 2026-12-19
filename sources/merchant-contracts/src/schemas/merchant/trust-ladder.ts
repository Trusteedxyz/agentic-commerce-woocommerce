/**
 * Escalera de confianza (plan 2026-12-06, F1).
 *
 *   GET  /api/v1/stores/:storeId/trust-ladder          (sesión del comercio)
 *   POST /api/v1/stores/:storeId/trust-ladder
 *   GET  /v1/embed/merchant/trust-ladder               (embed)
 *   POST /v1/embed/merchant/trust-ladder
 *
 * Con `TRUST_LADDER_ENABLED` apagada las cuatro rutas responden 404.
 * Un hecho con `measured: false` NO se pinta como 0: se muestra «no hemos
 * podido comprobar este dato ahora mismo».
 */
import { z } from "zod";

export const TRUST_RUNG_IDS = [
  "cotizar",
  "con_aprobacion",
  "delegada",
] as const;
export const TrustRungSchema = z.enum(TRUST_RUNG_IDS);
export const DetectedTrustRungSchema = z.enum([
  ...TRUST_RUNG_IDS,
  "personalizado",
]);

export const TrustLadderFactKeySchema = z.enum([
  "days_in_rung",
  "agents_seen",
  "purchase_attempts_stopped",
  "rules_would_have_fired",
  "approvals_decided",
  "approvals_expired",
  "price_reconfirmations",
  "receipts_without_unknown_outcome",
]);

export const TrustLadderFactSchema = z.object({
  key: TrustLadderFactKeySchema,
  measured: z.boolean(),
  value: z.number().int().min(0).optional(),
  detail: z.record(z.unknown()).optional(),
  met: z.boolean().optional(),
});

export const TrustLadderReadinessSchema = z.object({
  from: TrustRungSchema,
  to: TrustRungSchema,
  basis: z.enum(["since_rung", "last_30_days"]),
  countedSince: z.string().datetime(),
  guidance: z.object({
    minDays: z.number().int(),
    minApprovals: z.number().int(),
  }),
  facts: z.array(TrustLadderFactSchema),
  meetsGuidance: z.boolean(),
});

export const TrustLadderStateSchema = z.object({
  rung: DetectedTrustRungSchema,
  since: z.string().datetime().nullable(),
  readiness: TrustLadderReadinessSchema.nullable(),
});

/** Cuerpo del POST. `approvalMinCents` sólo con `delegada`. */
export const SetTrustRungBodySchema = z
  .object({
    rung: TrustRungSchema,
    approvalMinCents: z.number().int().min(1).max(10_000_000).optional(),
  })
  .strict()
  .refine((b) => b.approvalMinCents === undefined || b.rung === "delegada", {
    message: "approvalMinCents_requires_delegada",
    path: ["approvalMinCents"],
  });

export const SetTrustRungResponseSchema = z.object({
  rung: TrustRungSchema,
  ruleSetVersion: z.number().int().nullable(),
});

export type TrustRungId = z.infer<typeof TrustRungSchema>;
export type TrustLadderState = z.infer<typeof TrustLadderStateSchema>;
export type SetTrustRungBody = z.infer<typeof SetTrustRungBodySchema>;
