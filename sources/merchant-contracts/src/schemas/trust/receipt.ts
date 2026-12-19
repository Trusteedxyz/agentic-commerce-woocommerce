/**
 * Trust receipts JWS.
 *
 * Receipts are detached JWS signed with the merchant's active manifest-signing
 * Ed25519 key. The JWS is verifiable offline against the JWKS
 * snapshot endpoint published at issuance time.
 *
 * Privacy: outputHash is SHA-256 of the canonical (RFC 8785) output, NOT the
 * raw output. Raw output remains in OAuthAuditLog encrypted at rest.
 */
import { z } from "zod";

export const TrustReceiptBucketSchema = z.enum([
  "discovery",
  "customer",
  "checkout",
]);
export type TrustReceiptBucket = z.infer<typeof TrustReceiptBucketSchema>;

/** Resultado de liquidación del recibo. `null` = el servidor no lo informa. */
export const TrustReceiptOutcomeSchema = z.enum(["SUCCESS", "FAILURE"]);
export type TrustReceiptOutcome = z.infer<typeof TrustReceiptOutcomeSchema>;

export const TrustReceiptSchema = z.object({
  id: z.string().min(1),
  callId: z.string().min(1),
  agentId: z.string().min(1),
  merchantId: z.string().min(1),
  bucket: TrustReceiptBucketSchema,
  tool: z.string().min(1),
  inputHash: z.string().regex(/^[a-f0-9]{64}$/, "expected SHA-256 hex"),
  outputHash: z.string().regex(/^[a-f0-9]{64}$/, "expected SHA-256 hex"),
  signingKeyKid: z.string().min(1),
  jws: z.string().min(1),
  jwksSnapshotUrl: z.string().url().nullish(),
  outcome: TrustReceiptOutcomeSchema.nullish(),
  /**
   * `true` sólo si el recibo está enlazado a un pedido que la plataforma
   * confirmó. Un `outcome: SUCCESS` de cierre sin pedido NO es una venta (p.
   * ej. en Shopify es el enlace de pago entregado). Ausente en servidores
   * anteriores a 2026-10-17.
   */
  orderLinked: z.boolean().nullish(),
  /** Cliente que hizo la llamada, DECLARADO salvo `verified: true`. */
  client: z
    .object({
      label: z.enum([
        "chatgpt",
        "claude",
        "gemini",
        "grok",
        "script",
        "other",
        "unknown",
      ]),
      verified: z.boolean(),
    })
    .nullish(),
  /**
   * Venta a la que pertenece el recibo: id del pedido y productos. `null` si
   * el recibo no está enlazado a una venta (carrito, búsqueda…). Ausente en
   * servidores anteriores a 2026-11-03.
   */
  sale: z
    .object({
      orderId: z.string().nullable(),
      products: z.array(z.object({ title: z.string(), quantity: z.number() })),
    })
    .nullish(),
  createdAt: z.string().datetime(),
});

export const TrustReceiptsListQuerySchema = z.object({
  agentId: z.string().optional(),
  bucket: TrustReceiptBucketSchema.optional(),
  tool: z.string().optional(),
  /** Texto libre: id del recibo o de la llamada. */
  q: z.string().optional(),
  /** Id de la venta (pedido de la plataforma). */
  orderId: z.string().optional(),
  /** Título exacto de un producto vendido. */
  product: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(50),
});

export const TrustReceiptsListResponseSchema = z.object({
  items: z.array(TrustReceiptSchema),
  nextCursor: z.string().nullable(),
});

export const TrustReceiptExportRequestSchema = z.object({
  agentId: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  format: z.enum(["jws-zip", "json-bulk"]).default("jws-zip"),
});

export const TrustReceiptExportResponseSchema = z.object({
  jobId: z.string().min(1),
  status: z.literal("queued"),
});
