/**
 * Merchant rule stats panel contract.
 *
 * Shape for `GET /v1/embed/merchant/stats?window=7`. `apps/api` serves this
 * shape. Este paquete es la fuente de verdad — las demás superficies se
 * alinean a ESTE esquema.
 *
 * Lo consumen DOS paneles, sin código de UI compartido:
 *   - `apps/shopify-admin/app/routes/app.merchant.rules.jsx` (app de Shopify).
 *   - `packages/wp-plugin/.../admin-spa` página «Mis reglas», el mismo bundle
 *     servido por WooCommerce, PrestaShop, Magento y Odoo.
 *
 * Por eso la interpretación de una fila vive aquí y no en cada panel: ver
 * `rule-evaluation-state.ts`.
 *
 * `window` is the human-readable rolling window label (e.g. "7" or "7d").
 * Each rule row reports how many agent checkouts were blocked vs allowed
 * through under fail-open behaviour during the window.
 *
 * `allowedCount` (2026-08-25) es OPCIONAL a propósito. Sin él, una regla con
 * `blockedCount: 0` y `failOpenCount: 0` es indistinguible de una regla que
 * NUNCA se evaluó — el panel no pintaba nada en ambos casos, y "no bloqueó
 * porque todo pasó limpio" no es lo mismo que "no la mira nadie". Opcional y
 * no obligatorio porque los plugins se distribuyen aparte de la API: un panel
 * nuevo puede hablar con una API vieja que aún no lo publique, y ahí la
 * respuesta correcta es "no medido", no un cero inventado.
 */
import { z } from "zod";

export const MerchantRuleStatRowSchema = z.object({
  ruleCode: z.string(),
  blockedCount: z.number().int().nonnegative(),
  failOpenCount: z.number().int().nonnegative(),
  /** Ausente = la API no lo publica todavía ⇒ "no medido", nunca 0. */
  allowedCount: z.number().int().nonnegative().optional(),
  /**
   * La regla actuó en modo observe: habría bloqueado y no lo hizo. Es la cifra
   * que justifica pasar a `enforce`, y hasta 2026-08-25 no salía por ningún
   * lado — `OBSERVE` no caía en ninguno de los tres cubos de la clasificación,
   * así que una regla con 300 actuaciones se publicaba con todo a 0.
   */
  observedCount: z.number().int().nonnegative().optional(),
  /**
   * Ni pasó ni se rechazó: espera a una persona (R043 aprobación del
   * comerciante, R047 confirmación del cliente). Separado de `blockedCount` a
   * propósito: contarlo como bloqueo inflaría la tasa de rechazo con
   * operaciones que el propio comerciante pidió confirmar.
   */
  pendingConfirmationCount: z.number().int().nonnegative().optional(),
});

export const MerchantRuleStatsSchema = z.object({
  window: z.string(),
  rules: z.array(MerchantRuleStatRowSchema),
  /** ALLOW/no_evaluator ponderados por 1/sampleRate (recuento estimado). */
  estimated: z.boolean().optional(),
  /** `false` = la agregación falló: no es «sin actividad» (M-10). */
  measured: z.boolean().optional(),
  sampleRate: z.number().nullable().optional(),
});

export type MerchantRuleStatRow = z.infer<typeof MerchantRuleStatRowSchema>;
export type MerchantRuleStats = z.infer<typeof MerchantRuleStatsSchema>;
