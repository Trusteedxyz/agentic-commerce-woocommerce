/**
 * Audit log query.
 *
 * Endpoint: GET /v1/trust/audit
 *
 * Hash chain integrity: the response includes a flag whether the queried
 * range walks the per-merchant hash chain without gaps (computed inline for
 * the latest 100 entries; full verify runs in cron job).
 */
import { z } from "zod";

export const AuditLogEntrySchema = z.object({
  id: z.string().min(1),
  merchantId: z.string().min(1),
  agentId: z.string().nullable(),
  bucket: z.string().nullable(),
  tool: z.string().nullable(),
  source: z.enum([
    "portal",
    "shopify-embed",
    "wp-embed",
    "api",
    "mcp",
    "webhook",
  ]),
  outcome: z.string().min(1),
  prevHash: z.string().nullable(),
  entryHash: z.string().min(1),
  metadata: z.record(z.unknown()).default({}),
  createdAt: z.string().datetime(),
});

export const AuditLogQuerySchema = z.object({
  agentId: z.string().optional(),
  bucket: z.string().optional(),
  tool: z.string().optional(),
  source: AuditLogEntrySchema.shape.source.optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(50),
});

export const AuditLogQueryResponseSchema = z.object({
  items: z.array(AuditLogEntrySchema),
  nextCursor: z.string().nullable(),
  chainIntegrity: z.object({
    verified: z.boolean(),
    verifiedThrough: z.string().min(1).nullable(),
    note: z.string().optional(),
  }),
});
