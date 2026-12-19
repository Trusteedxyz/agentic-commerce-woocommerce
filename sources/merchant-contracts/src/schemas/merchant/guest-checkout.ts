/**
 * Compras de invitado de agentes (interruptor del comerciante + lista de
 * agentes de invitado, solo lectura).
 *
 * `client.label` es lo que el cliente DECLARA; solo `verified: true` es una
 * afirmación comprobada (firma HTTP válida de un proveedor reconocido).
 */
import { z } from "zod";

/**
 * Tipos de Client que el panel muestra y que el comerciante puede bloquear en
 * las compras de invitado. Orden estable: es el orden del panel.
 */
export const GUEST_CLIENT_TYPES = [
  "chatgpt",
  "claude",
  "gemini",
  "grok",
  "script",
  "other",
  "unknown",
] as const;

export const AgentClientLabelSchema = z.enum(GUEST_CLIENT_TYPES);
export type AgentClientLabel = z.infer<typeof AgentClientLabelSchema>;

export const AgentClientSchema = z.object({
  label: AgentClientLabelSchema,
  verified: z.boolean(),
});

export const GuestCheckoutSettingSchema = z.object({
  /** La plataforma ha habilitado las compras de invitado en esta tienda. */
  platformEnabled: z.boolean(),
  /** El comerciante las permite (siempre true si no las ha desactivado). */
  merchantEnabled: z.boolean(),
  /** Estado efectivo: plataforma Y comerciante. */
  effective: z.boolean(),
  /**
   * Tipos de Client que el comerciante ha bloqueado para invitados. El tipo lo
   * DECLARA el cliente (User-Agent): bloquea al que no lo falsifica.
   */
  blockedClients: z.array(AgentClientLabelSchema).default([]),
});
export type GuestCheckoutSetting = z.infer<typeof GuestCheckoutSettingSchema>;

export const GuestCheckoutUpdateSchema = z
  .object({
    enabled: z.boolean().optional(),
    blockedClients: z
      .array(AgentClientLabelSchema)
      .refine((l) => new Set(l).size === l.length, "duplicated client type")
      .optional(),
  })
  .refine(
    (v) => v.enabled !== undefined || v.blockedClients !== undefined,
    "nothing to update"
  );

export const GuestAgentSchema = z.object({
  id: z.string().min(1),
  revoked: z.boolean(),
  createdAt: z.string().datetime(),
  calls30d: z.number().int().min(0),
  lastSeenAt: z.string().datetime().nullable(),
  client: AgentClientSchema,
});

export const GuestAgentsListResponseSchema = z.object({
  items: z.array(GuestAgentSchema),
});
