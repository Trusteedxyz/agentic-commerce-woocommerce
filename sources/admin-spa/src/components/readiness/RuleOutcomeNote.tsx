/**
 * qué pasó después de que una regla, YA EN ENFORCE,
 * pausase o bloquease una compra. Solo hechos con su ventana (D8): nunca
 * «falso positivo», «erróneas», porcentajes ni «desactiva».
 *
 * Rótulo de la sección: pendiente de decisión del usuario; esta
 * tarjeta usa `sectionTitle` de la copia (opción A del informe, la más
 * neutra) y queda detrás de `READINESS_RULE_OUTCOME_ENABLED` — hoy apagada,
 * así que la API responde 404 y este componente no pinta nada (comprobado
 * en el test de bandera apagada).
 */
import type React from "react";
import { z } from "zod";
import type { Translations } from "../../lib/i18n.js";

type Copy = Translations["misReglas"]["outcome"];

/** Mismo umbral que `MIN_SAMPLE_FOR_HINT` del servidor (muestra pequeña: no se sugiere nada). */
const MIN_SAMPLE_FOR_HINT = 5;

const PausedRuleRowSchema = z.object({
  ruleCode: z.string(),
  pausedOperations: z.number(),
  approvedOperations: z.number(),
  approvedThenCompleted: z.number(),
  rejectedOperations: z.number(),
  expiredOperations: z.number(),
  pendingOperations: z.number(),
  // C4 — pausas sin sesión verificada: no se pueden seguir, pero SÍ
  // frenaron una compra. Sin este campo una regla con sólo pausas sin
  // sesión no mostraba nada, como si no hubiera frenado nada.
  pausedWithoutSession: z.number(),
});
const BlockedRuleRowSchema = z.object({
  ruleCode: z.string(),
  blockedOperations: z.number(),
  blockedThenCompleted: z.number(),
});

export const RuleOutcomeResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    windowDays: z.number(),
    paused: z.object({
      status: z.enum(["ok", "read_failed"]),
      rules: z.array(PausedRuleRowSchema),
    }),
    blocked: z.object({
      status: z.enum(["ok", "read_failed", "not_computable"]),
      rules: z.array(BlockedRuleRowSchema),
    }),
  }),
});
export type RuleOutcomeResponse = z.infer<typeof RuleOutcomeResponseSchema>;

function fill(tpl: string, vars: Readonly<Record<string, number>>): string {
  return Object.entries(vars).reduce(
    (s, [k, v]) => s.split(`{{${k}}}`).join(String(v)),
    tpl
  );
}

/**
 * Una lectura fallida, o «sin justificantes de bloqueo», son del BLOQUE
 * entero (paused/blocked), no de una regla concreta: se dicen una sola vez
 * para toda la lista, no repetidas en cada fila.
 */
export function RuleOutcomeGlobalNotice({
  c,
  response,
  hasOtherError,
}: {
  c: Copy;
  response: RuleOutcomeResponse["data"] | undefined;
  /** C4 — un 5xx/timeout/esquema roto no trae `response`; distinto del 404 de bandera apagada. */
  hasOtherError?: boolean;
}): React.ReactElement | null {
  if (response === undefined && hasOtherError !== true) return null;
  const pausedFailed = response?.paused.status === "read_failed";
  const blockedFailed = response?.blocked.status === "read_failed";
  const blockedNotComputable = response?.blocked.status === "not_computable";
  if (
    !pausedFailed &&
    !blockedFailed &&
    !blockedNotComputable &&
    hasOtherError !== true
  )
    return null;
  return (
    <div className="amcp-rule-outcome-global-notice">
      {(pausedFailed || blockedFailed || hasOtherError === true) && (
        <p role="status">
          <small>{c.readFailed}</small>
        </p>
      )}
      {blockedNotComputable && (
        <p>
          <small>{c.blockedNotComputable}</small>
        </p>
      )}
    </div>
  );
}

export function RuleOutcomeNote({
  c,
  response,
  ruleCode,
}: {
  c: Copy;
  /** `undefined` = cargando, sin respuesta o la ruta no existe (bandera apagada). */
  response: RuleOutcomeResponse["data"] | undefined;
  ruleCode: string;
}): React.ReactElement | null {
  if (response === undefined) return null;

  const pausedRow =
    response.paused.status === "ok"
      ? response.paused.rules.find((r) => r.ruleCode === ruleCode)
      : undefined;
  const blockedRow =
    response.blocked.status === "ok"
      ? response.blocked.rules.find((r) => r.ruleCode === ruleCode)
      : undefined;
  const hasPaused =
    pausedRow !== undefined &&
    (pausedRow.pausedOperations > 0 || pausedRow.pausedWithoutSession > 0);
  const hasBlocked =
    blockedRow !== undefined && blockedRow.blockedOperations > 0;

  // Sin nada que decir para ESTA regla: no se pinta la sección, para no
  // repetir "sin compras paradas" en cada regla de la lista.
  if (!hasPaused && !hasBlocked) return null;

  return (
    <div className="amcp-rule-outcome">
      <p>
        <strong>{c.sectionTitle}</strong>
      </p>
      {hasPaused && pausedRow && (
        <>
          {pausedRow.pausedOperations > 0 && (
            <p>
              <small>
                {fill(c.pausedSummary, {
                  days: response.windowDays,
                  paused: pausedRow.pausedOperations,
                  approved: pausedRow.approvedOperations,
                  completed: pausedRow.approvedThenCompleted,
                })}
              </small>
            </p>
          )}
          {/* I4 — cada parte sólo si aporta algo: nunca "Rechazaste 0." ni
              compras paradas sin explicar porque caen fuera de las tres
              frases combinadas de antes. */}
          {pausedRow.rejectedOperations > 0 && (
            <p>
              <small>
                {fill(c.rejectedLine, {
                  rejected: pausedRow.rejectedOperations,
                })}
              </small>
            </p>
          )}
          {pausedRow.expiredOperations > 0 && (
            <p>
              <small>
                {fill(c.expiredLine, { expired: pausedRow.expiredOperations })}
              </small>
            </p>
          )}
          {pausedRow.pendingOperations > 0 && (
            <p>
              <small>
                {fill(c.pendingLine, {
                  pending: pausedRow.pendingOperations,
                })}
              </small>
            </p>
          )}
          {pausedRow.pausedWithoutSession > 0 && (
            <p>
              <small>
                {fill(c.untracked, { n: pausedRow.pausedWithoutSession })}
              </small>
            </p>
          )}
          {pausedRow.pausedOperations >= MIN_SAMPLE_FOR_HINT && (
            <p>
              <small>{c.pausedHint}</small>
            </p>
          )}
        </>
      )}
      {hasBlocked && blockedRow && (
        <>
          <p>
            <small>
              {fill(c.blockedSummary, {
                days: response.windowDays,
                blocked: blockedRow.blockedOperations,
                completed: blockedRow.blockedThenCompleted,
              })}
            </small>
          </p>
          <p>
            <small>{c.blockedPartial}</small>
          </p>
        </>
      )}
    </div>
  );
}
