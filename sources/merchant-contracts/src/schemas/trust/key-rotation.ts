/**
 * Manifest signing key rotation.
 *
 * Endpoint: POST /v1/trust/keys/rotate
 *
 * Grace period state machine (Q3 plan):
 *   pending  — new key minted, awaiting merchant confirmation (auto-revert >7d)
 *   active   — both keys live in JWKS; receipts signed with new key
 *   expired  — old key removed from JWKS; only new key valid
 *   extended — grace extended (max 1 auto + 1 manual, hard cap 180d total)
 *   reverted — rotation abandoned; old key restored
 */
import { z } from "zod";

export const KeyRotationGraceStatusSchema = z.enum([
  "pending",
  "active",
  "expired",
  "extended",
  "reverted",
]);

export const KeyRotationRequestSchema = z.object({
  gracePeriodDays: z.number().int().min(1).max(90).default(30),
});

export const KeyRotationGracePeriodSchema = z.object({
  id: z.string().min(1),
  merchantId: z.string().min(1),
  oldKeyKid: z.string().min(1),
  newKeyKid: z.string().min(1),
  status: KeyRotationGraceStatusSchema,
  graceEndsAt: z.string().datetime(),
  notifiedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const KeyRotationResponseSchema = KeyRotationGracePeriodSchema;

export const KeysStatusSchema = z.object({
  activeKid: z.string().min(1),
  retiredGraceKids: z.array(z.string().min(1)).default([]),
  lastRotatedAt: z.string().datetime().nullable(),
  daysSinceRotation: z.number().int().min(0).nullable(),
});
