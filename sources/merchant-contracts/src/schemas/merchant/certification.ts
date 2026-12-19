/**
 * Merchant certification.
 *
 * Endpoint: GET /v1/merchant/certification
 *
 * actionsRequired computed from cert state:
 *   expiry <30d → critical
 *   pending docs → warning
 *   verification queued → info
 *   expired → critical sin deadline
 */
import { z } from "zod";
import { ComplianceActionRequiredSchema } from "../trust/compliance.js";

export const CertificationAreaStatusSchema = z.enum([
  "active",
  "expiring_soon",
  "expired",
  "pending",
  "not_applicable",
]);

export const CertificationAreaViewSchema = z.object({
  status: CertificationAreaStatusSchema,
  expiresAt: z.string().datetime().nullable(),
  pendingSteps: z.array(z.string()).default([]),
  actionsRequired: z.array(ComplianceActionRequiredSchema).default([]),
});

export const MerchantCertificationViewSchema = z.object({
  eidas: CertificationAreaViewSchema,
  kyc: CertificationAreaViewSchema,
  schemaOrg: CertificationAreaViewSchema,
});
