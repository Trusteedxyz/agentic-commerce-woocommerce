/**
 * por cada regla EN OBSERVACIÓN, cuántas veces
 * habría pausado o bloqueado una operación. Solo recuentos (D8): nunca «falso
 * positivo» ni «frenadas y luego aprobadas» (eso es E7b, aparte).
 */
import type React from "react";
import { z } from "zod";
import type { Translations } from "../../lib/i18n.js";

type Copy = Translations["misReglas"]["impact"];

export const RuleImpactResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    status: z.enum(["ok", "read_failed"]),
    windowDays: z.number(),
    rules: z.array(
      z.object({
        ruleCode: z.string(),
        wouldHavePaused: z.number(),
        wouldHaveBlocked: z.number(),
      })
    ),
  }),
});
export type RuleImpactResponse = z.infer<typeof RuleImpactResponseSchema>;

/**
 * Una lectura fallida es del BLOQUE, no de una regla: se dice una sola vez
 * para toda la lista (`RuleImpactReadFailedNotice`), no en cada fila.
 */
export function RuleImpactReadFailedNotice({
  c,
  response,
  hasOtherError,
}: {
  c: Copy;
  response: RuleImpactResponse["data"] | undefined;
  /**
   * C4 — un 5xx, un timeout o una respuesta que no pasa el esquema no
   * traen `response` (la petición entera falló, no sólo el cálculo), y por
   * eso no basta con mirar `response?.status`. `undefined` cubre también
   * "bandera apagada" (404), que NO debe decir nada.
   */
  hasOtherError?: boolean;
}): React.ReactElement | null {
  if (response?.status !== "read_failed" && hasOtherError !== true) return null;
  return (
    <p role="status" className="amcp-rule-impact-read-failed">
      <small>{c.readFailed}</small>
    </p>
  );
}

export function RuleImpactNote({
  c,
  response,
  ruleCode,
}: {
  c: Copy;
  /** `undefined` = cargando, sin respuesta o la ruta no existe (bandera apagada). */
  response: RuleImpactResponse["data"] | undefined;
  ruleCode: string;
}): React.ReactElement | null {
  if (response === undefined || response.status !== "ok") return null;
  const row = response.rules.find((r) => r.ruleCode === ruleCode);
  // Sin fila: la regla no está en observación, nada que decir aquí.
  if (row === undefined) return null;
  // I3 — un cero AQUÍ es una MEDICIÓN (la regla está en observación y no
  // frenó nada), distinta de "sin datos": se dice, no se calla.
  if (row.wouldHavePaused === 0 && row.wouldHaveBlocked === 0) {
    return (
      <p className="amcp-rule-impact">
        <small>{c.none.replace("{{days}}", String(response.windowDays))}</small>
        <br />
        <small>{c.observeOrderNote}</small>
      </p>
    );
  }
  return (
    <p className="amcp-rule-impact">
      <small>
        {row.wouldHavePaused > 0 &&
          c.wouldHavePaused
            .replace("{{days}}", String(response.windowDays))
            .replace("{{n}}", String(row.wouldHavePaused))}
        {row.wouldHavePaused > 0 && row.wouldHaveBlocked > 0 && " "}
        {row.wouldHaveBlocked > 0 &&
          c.wouldHaveBlocked
            .replace("{{days}}", String(response.windowDays))
            .replace("{{n}}", String(row.wouldHaveBlocked))}
      </small>
      <br />
      <small>{c.observeOrderNote}</small>
    </p>
  );
}
