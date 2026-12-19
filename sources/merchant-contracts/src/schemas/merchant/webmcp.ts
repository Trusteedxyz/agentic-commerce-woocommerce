/**
 * Merchant WebMCP L2 bridge config.
 *
 * Endpoints:
 *   GET /v1/merchant/webmcp
 *   PUT /v1/merchant/webmcp
 *   GET /v1/merchant/webmcp/snippet
 */
import { z } from "zod";

export const WebmcpAdapterSchema = z.enum([
  "shopify-theme",
  "woocommerce-plugin",
  "custom-snippet",
]);

export const MerchantWebmcpViewSchema = z.object({
  enabled: z.boolean(),
  detectedAdapter: WebmcpAdapterSchema.nullable(),
  bridgeLastSeenAt: z.string().datetime().nullable(),
  updatedAt: z.string().datetime(),
});

export const MerchantWebmcpUpdateRequestSchema = z.object({
  enabled: z.boolean(),
});

export const MerchantWebmcpSnippetResponseSchema = z.object({
  snippet: z.string().min(1),
  hash: z.string().regex(/^[a-f0-9]{64}$/),
  generatedAt: z.string().datetime(),
});
