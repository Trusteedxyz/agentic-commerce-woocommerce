/**
 * Merchant agents allowlist.
 *
 * Endpoints:
 *   GET  /v1/merchant/agents
 *   GET  /v1/merchant/agents/:id
 *   POST /v1/merchant/agents/:id/{revoke,allow,probation}
 *   POST /v1/merchant/agents/bulk (Q2 plan)
 */
import { z } from "zod";

export const AgentAllowlistStateSchema = z.enum([
  "allow",
  "block",
  "probation",
  "pending",
]);

export const MerchantAgentViewSchema = z.object({
  id: z.string().min(1),
  agentId: z.string().min(1),
  /**
   * @deprecated Solo compat con admin-spa ya instalados (esquema viejo la exige).
   * El embed envía el id opaco real de la clave, no una clave pública; los clientes
   * nuevos no la pintan.
   */
  publicKey: z.string().min(1).optional(),
  displayName: z.string().nullable(),
  state: AgentAllowlistStateSchema,
  agenticTrustScore: z.number().int().min(0).max(100).nullable(),
  /**
   * @deprecated Alias de `purchasesLast30d` (null -> 0) solo para admin-spa ya instalados.
   * No son «llamadas». Los clientes nuevos usan `purchasesLast30d`.
   */
  callsLast30d: z.number().int().min(0).optional(),
  /** Pedidos ACP cobrados atribuidos al agente en 30 d; `null` = no medido. */
  purchasesLast30d: z.number().int().min(0).nullable().optional(),
  /**
   * Vista de identidad (plan 2026-12-06 F2). Sólo viaja con
   * `MERCHANT_AGENTS_IDENTITY_VIEW_ENABLED`; ausente = la respuesta de siempre.
   * Se bloquea la CREDENCIAL, nunca lo que el agente declara de sí mismo.
   */
  credentialKind: z.enum(["api_key", "oauth"]).optional(),
  /**
   * Firma del último evento de la credencial en 30 días: `verified` (la
   * comprobamos), `unverified`, `spoofed` (falsa) o `none` (sin firma).
   * `null` = no medido: nunca se pinta como `none` ni como `verified`.
   */
  signatureStatus: z
    .enum(["verified", "unverified", "spoofed", "none"])
    .nullable()
    .optional(),
  /** Cliente que el agente DICE ser (declarado; no verificado). */
  declaredClient: z.string().nullable().optional(),
  /** Rechazos de esta credencial por el comercio en 30 días; `null` = no medido. */
  blockedAttempts30d: z.number().int().min(0).nullable().optional(),
  /** Clave revocada/caducada globalmente: «permitir» desde el comercio no surte efecto. */
  credentialRevoked: z.boolean().optional(),
  lastCallAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});

export const MerchantAgentsListQuerySchema = z.object({
  state: AgentAllowlistStateSchema.optional(),
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(50),
});

export const MerchantAgentsListResponseSchema = z.object({
  items: z.array(MerchantAgentViewSchema),
  nextCursor: z.string().nullable(),
});

export const AgentMutationActionSchema = z.enum([
  "revoke",
  "allow",
  "probation",
]);

export const AgentMutationRequestSchema = z.object({
  reason: z.string().min(3).max(500),
});

export const AgentMutationResponseSchema = z.object({
  id: z.string().min(1),
  state: AgentAllowlistStateSchema,
  updatedAt: z.string().datetime(),
});

export const AgentBulkMutationRequestSchema = z.object({
  items: z
    .array(
      z.object({
        agentId: z.string().min(1),
        action: AgentMutationActionSchema,
        reason: z.string().min(3).max(500),
      })
    )
    .min(1)
    .max(50),
});

export const AgentBulkMutationResponseSchema = z.object({
  succeeded: z.array(z.string()),
  failed: z.array(
    z.object({
      agentId: z.string().min(1),
      error: z.string(),
    })
  ),
});
