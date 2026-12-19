/**
 * Compliance dashboard.
 *
 * Endpoint: GET /v1/trust/compliance
 *
 * Read-only aggregator over specs 032 (eIDAS), 036 (PCI scope SAQ-A), GDPR DSAR.
 * NEVER duplicates business logic — only proxies status.
 */
import { z } from "zod";

export const ComplianceDimensionStatusSchema = z.enum([
  "ok",
  "action_required",
  "unavailable",
]);

export const ComplianceActionRequiredSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  severity: z.enum(["info", "warning", "critical"]),
  actionUrl: z.string().optional(),
  deadline: z.string().datetime().optional(),
});

export const ComplianceDimensionSchema = z.object({
  status: ComplianceDimensionStatusSchema,
  lastChecked: z.string().datetime(),
  actionsRequired: z.array(ComplianceActionRequiredSchema).default([]),
});

export const ComplianceResponseSchema = z.object({
  gdpr: ComplianceDimensionSchema,
  eidas: ComplianceDimensionSchema,
  pci: ComplianceDimensionSchema,
  schemaOrg: ComplianceDimensionSchema,
});

export const ComplianceSummarySchema = z.object({
  overallStatus: ComplianceDimensionStatusSchema,
  pendingActionsCount: z.number().int().min(0),
  actions: z.array(ComplianceActionRequiredSchema).optional(),
});
