/**
 * Merchant NLWeb discovery.
 *
 * Endpoints:
 *   GET  /v1/merchant/nlweb/status
 *   POST /v1/merchant/nlweb/reindex
 *
 * Status updated via polling 10s (Q3 plan: SSE deferred).
 */
import { z } from "zod";

export const NlwebStatusSchema = z.enum([
  "idle",
  "indexing",
  "error",
  "never_indexed",
]);

export const MerchantNlwebStatusSchema = z.object({
  status: NlwebStatusSchema,
  lastIndexedAt: z.string().datetime().nullable(),
  productsIndexed: z.number().int().min(0),
  lastError: z.string().nullable(),
  jobId: z.string().nullable(),
});

export const MerchantNlwebReindexResponseSchema = z.object({
  jobId: z.string().min(1),
  enqueuedAt: z.string().datetime(),
});
