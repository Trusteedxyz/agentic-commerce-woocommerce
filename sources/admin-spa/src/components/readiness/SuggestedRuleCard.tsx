/**
 * una regla sugerida para un hallazgo de Readiness.
 *
 * El texto de «qué hace la regla» lo compone el servidor (`explanation`, ya
 * en el idioma del panel; catálogo `rule-suggestion-catalog.ts`): esta tarjeta
 * sólo añade el botón y los desenlaces de activarla. Activa SIEMPRE en
 * observación — nunca frena ni pausa ninguna compra — y solo sobre una regla
 * ausente o apagada (lo re-comprueba el servidor al aplicar).
 */
import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import type { Translations } from "../../lib/i18n.js";

type Copy = Translations["agentReadiness"]["findings"]["suggestion"];

export interface SuggestedRuleView {
  readonly ruleCode: string;
  readonly mode: "observe";
  readonly params: Readonly<Record<string, unknown>>;
  /** Ya redactada por el servidor en el idioma del panel. */
  readonly explanation: string;
}

const ActivateResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ ruleCode: z.string(), mode: z.string() }),
});

/** `result.reason` del backend → clave de copia del error. */
const ERROR_COPY_KEY = {
  not_suggestible: "errorNotSuggestible",
  invalid_params: "errorInvalidParams",
  rule_already_active: "errorAlreadyActive",
  no_signal: "errorNoSignal",
  apply_rejected: "errorApplyRejected",
  rule_changed_meanwhile: "errorChangedMeanwhile",
  read_failed: "errorReadFailed",
} as const satisfies Record<string, keyof Copy>;

/**
 * Reintentar no cambia estos tres: la regla ya existe, o no puede funcionar
 * en esta tienda. El botón se oculta en vez de invitar a pulsarlo otra vez.
 */
const DEFINITIVE_REASONS = new Set([
  "not_suggestible",
  "rule_already_active",
  "no_signal",
]);

function errorReason(err: unknown): string | undefined {
  const body = (err as { body?: { error?: unknown } } | null)?.body;
  const reason = body?.error;
  return typeof reason === "string" ? reason : undefined;
}

function errorCopy(c: Copy, reason: string | undefined): string {
  if (reason !== undefined && reason in ERROR_COPY_KEY) {
    return c[ERROR_COPY_KEY[reason as keyof typeof ERROR_COPY_KEY]];
  }
  return c.errorGeneric;
}

export function SuggestedRuleCard({
  c,
  suggestion,
  unreadable,
}: {
  c: Copy;
  suggestion: SuggestedRuleView | undefined;
  /** la sugerencia no se pudo comprobar (avería de lectura). */
  unreadable: boolean | undefined;
}): React.ReactElement | null {
  const qc = useQueryClient();
  // I1 — al activar, el hallazgo deja de traer `suggestedRule` (la regla ya
  // existe) y `suggestion` pasa a `undefined` tras invalidar. El mensaje de
  // éxito se guarda aparte para no depender de una prop que acaba de
  // desaparecer: si no, «Activada…» se veía sólo un instante.
  const [activatedExplanation, setActivatedExplanation] = React.useState<
    string | null
  >(null);

  const mutation = useMutation({
    mutationFn: () =>
      apiClient.post(
        `/v1/embed/merchant/readiness/suggested-rules/${encodeURIComponent(
          suggestion?.ruleCode ?? ""
        )}/activate`,
        suggestion?.params !== undefined &&
          Object.keys(suggestion.params).length > 0
          ? { params: suggestion.params }
          : {},
        ActivateResponseSchema
      ),
    onSuccess: () => {
      setActivatedExplanation(suggestion?.explanation ?? null);
      // La regla pasa a existir en «Mis reglas» y el hallazgo puede cambiar
      // de prescripción (ya no sugiere activar lo que acaba de activarse).
      void qc.invalidateQueries({ queryKey: ["merchant-rules"] });
      void qc.invalidateQueries({ queryKey: ["agent-readiness"] });
    },
    onError: (err) => {
      const reason = errorReason(err);
      // `rule_already_active`: alguien más la activó; refrescar lo refleja.
      if (reason === "rule_already_active") {
        void qc.invalidateQueries({ queryKey: ["merchant-rules"] });
        void qc.invalidateQueries({ queryKey: ["agent-readiness"] });
      }
    },
  });

  if (activatedExplanation !== null) {
    return (
      <div className="amcp-rule-suggestion" data-testid="rule-suggestion">
        <p>{activatedExplanation}</p>
        <p role="status">
          <small>{c.activatedMsg}</small>
        </p>
      </div>
    );
  }
  if (unreadable === true) {
    return (
      <p role="status" className="amcp-rule-suggestion-unreadable">
        <small>{c.unreadable}</small>
      </p>
    );
  }
  if (suggestion === undefined) return null;

  const reason = mutation.isError ? errorReason(mutation.error) : undefined;
  // Reintentar no cambia un error definitivo: se oculta el botón en vez de
  // invitar a pulsarlo otra vez.
  const definitive = reason !== undefined && DEFINITIVE_REASONS.has(reason);

  return (
    <div className="amcp-rule-suggestion" data-testid="rule-suggestion">
      <p>{suggestion.explanation}</p>
      {!definitive && (
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
        >
          {mutation.isPending ? c.activating : c.activateButton}
        </button>
      )}
      {mutation.isError && (
        <p role="alert">
          <small>{errorCopy(c, reason)}</small>
        </p>
      )}
    </div>
  );
}
