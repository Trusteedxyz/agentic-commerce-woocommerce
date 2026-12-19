/**
 * Lógica de presentación de las sondas de coherencia, compartida por las DOS
 * superficies que pintan el snapshot de `GET /v1/embed/agent-readiness/overview`:
 * la app de Shopify (`apps/shopify-admin`) y la SPA de los cuatro plugins
 * (`admin-spa`).
 *
 * POR QUÉ AQUÍ. Esta lógica vivía dos
 * veces y las dos copias divergieron: Shopify no separaba las averías de
 * plataforma y le sumaba C6/C9/C11/C13/C17 al «no cuadra» del comerciante
 * (A8), y explicaba una sonda que no se comprobará NUNCA como «esta vez no
 * había datos» (U5). Con una sola implementación el mismo snapshot no puede
 * dar dos números ni dos explicaciones.
 *
 * Deliberadamente SIN textos. Devuelve claves y categorías; cada superficie
 * las traduce con su propio diccionario (ES/EN), porque las dos tienen motor de
 * i18n y formato de plantilla distintos (`{n}` frente a `{count}`).
 *
 * Deliberadamente tolerante con los valores: los tipos de entrada son `string`
 * y no uniones cerradas, porque la SPA viaja compilada dentro de plugins que el
 * comerciante actualiza cuando quiere. Un valor que esta versión no conoce cae
 * a la rama conservadora de cada función; nunca lanza.
 */

/** Las cuatro clases de vacío de una sonda no evaluada, en el orden en que se pintan. */
export const UNEVALUATED_ORDER = [
  "needs_setup",
  "awaiting_data",
  "not_applicable",
  "check_failed",
] as const;

export type UnevaluatedReasonValue = (typeof UNEVALUATED_ORDER)[number];

/** Los tres resultados de una sonda que el contrato conoce hoy. */
export const KNOWN_OUTCOMES = [
  "coherent",
  "incoherent",
  "not_evaluated",
] as const;

export type KnownOutcome = (typeof KNOWN_OUTCOMES)[number];

/** Lo mínimo de una fila de sonda que estas funciones miran. */
export interface ProbePresentationInput {
  readonly probeId?: string;
  readonly outcome?: string;
  readonly scope?: string | undefined;
  readonly unevaluatedReason?: string | undefined;
  readonly requires?: string | undefined;
  readonly observedCode?: string | undefined;
}

export function isKnownOutcome(outcome: unknown): outcome is KnownOutcome {
  return (KNOWN_OUTCOMES as readonly unknown[]).includes(outcome);
}

export function isKnownUnevaluatedReason(
  reason: unknown
): reason is UnevaluatedReasonValue {
  return (UNEVALUATED_ORDER as readonly unknown[]).includes(reason);
}

/**
 * Reparto por ámbito: las del comerciante y las nuestras.
 *
 * Sólo `scope === "platform"` va a la tira de plataforma. Sin `scope` (API
 * anterior) o con un ámbito desconocido, la fila se queda del lado del
 * comerciante: equivocarse hacia «esto puede ser tuyo» le sobra información;
 * el error contrario le escondería un problema real.
 */
export function splitByScope<T extends ProbePresentationInput>(
  probes: readonly T[]
): { readonly merchant: readonly T[]; readonly platform: readonly T[] } {
  return {
    merchant: probes.filter((p) => p.scope !== "platform"),
    platform: probes.filter((p) => p.scope === "platform"),
  };
}

/**
 * El número de «no cuadra» que se le enseña AL COMERCIANTE.
 *
 * Por orden: la cifra del servidor (`merchantIncoherenceCount`, que es la
 * fuente — `coherence-run.store.ts` prohíbe recontar en la UI); si no llega
 * pero las filas traen `scope`, las incoherentes que NO son de plataforma
 * (cuadra con la tira que se pinta aparte); y si tampoco hay `scope`, el total
 * de siempre (`incoherenceCount`), porque sin tira de plataforma esconder parte
 * del total dejaría un número sin cuadrar.
 */
export function merchantIncoherenceCount(coherence: {
  readonly incoherenceCount?: number | undefined;
  readonly merchantIncoherenceCount?: number | undefined;
  readonly probes: readonly ProbePresentationInput[];
}): number {
  if (typeof coherence.merchantIncoherenceCount === "number") {
    return coherence.merchantIncoherenceCount;
  }
  const incoherentes = coherence.probes.filter(
    (p) => p.outcome === "incoherent"
  );
  if (coherence.probes.some((p) => p.scope !== undefined)) {
    return incoherentes.filter((p) => p.scope !== "platform").length;
  }
  return coherence.incoherenceCount ?? incoherentes.length;
}

/**
 * Cuántas averías NUESTRAS se le enseñan aparte al comerciante: la cifra del
 * servidor (`platformIncidentCount`) o, con una API anterior, las incoherentes
 * de `scope: "platform"`. La tira de plataforma la necesita para decir cuántas
 * son sin recontar a su manera.
 */
export function platformIncidentTotal(coherence: {
  readonly platformIncidentCount?: number | undefined;
  readonly probes: readonly ProbePresentationInput[];
}): number {
  if (typeof coherence.platformIncidentCount === "number") {
    return coherence.platformIncidentCount;
  }
  return coherence.probes.filter(
    (p) => p.scope === "platform" && p.outcome === "incoherent"
  ).length;
}

export interface UnevaluatedGroup<T> {
  readonly reason: UnevaluatedReasonValue;
  readonly probes: readonly T[];
}

/**
 * Reparte las no evaluadas por la clase de su vacío.
 *
 * Sólo los grupos con filas; aparte, las que no traen una categoría conocida
 * (API anterior, o una categoría nueva que esta versión aún no sabe nombrar).
 * Ésas NO se fuerzan a ningún grupo: meterlas en cualquier casilla sería
 * inventarle al comerciante una acción que nadie ha determinado.
 */
export function groupByUnevaluatedReason<T extends ProbePresentationInput>(
  probes: readonly T[]
): {
  readonly groups: readonly UnevaluatedGroup<T>[];
  readonly sinCategoria: readonly T[];
} {
  const groups = UNEVALUATED_ORDER.map((reason) => ({
    reason,
    probes: probes.filter((p) => p.unevaluatedReason === reason),
  })).filter((g) => g.probes.length > 0);

  return {
    groups,
    sinCategoria: probes.filter(
      (p) => !isKnownUnevaluatedReason(p.unevaluatedReason)
    ),
  };
}

/** Las frases posibles de «por qué no se comprobó». Cada superficie las traduce. */
export type WhyNotCheckedKey =
  | "whyCheckFailed"
  | "whyTokenUnusable"
  | "whyReadAccess"
  | "whyNotApplicable"
  | "whyAwaitingData"
  | "whyNeedsSetup"
  | "whyConnector"
  | "whyOrderHistory"
  | "whyNoData";

/**
 * Por qué una sonda no se pudo comprobar, como clave de diccionario.
 *
 * El orden es la mitad de la función:
 *  1. `check_failed` antes que `requires`: una sonda de conector que falló al
 *     LEER, con la tienda conectada, decía «conecta tu tienda» (C3/C4,
 *     2026-09-15).
 *  2. El código observado dice POR QUÉ no se pudo leer (token caducado, sin
 *     acceso de lectura, plataforma sin soporte), cosa que `requires` no dice.
 *  3. U5 — `not_applicable` es «no se comprobará nunca aquí», y NO «esta vez
 *     no había datos», que da a entender que algún día se comprobará.
 *  4. Sólo al final, qué necesita la sonda (`requires`).
 */
export function whyNotCheckedKey(p: ProbePresentationInput): WhyNotCheckedKey {
  if (p.unevaluatedReason === "check_failed") return "whyCheckFailed";

  const code = p.observedCode ?? "";
  if (code.endsWith(".token_unusable")) return "whyTokenUnusable";
  if (code.endsWith(".no_read_access")) return "whyReadAccess";
  if (
    p.unevaluatedReason === "not_applicable" ||
    code === "c5.observed.no_policy_source" ||
    code === "c5.observed.policy_scope_missing" ||
    code.endsWith(".platform_unsupported")
  ) {
    return "whyNotApplicable";
  }
  // C5 con la tienda leída y sin plazo declarado: no es falta de conexión.
  if (code === "c5.observed.insufficient") return "whyNoData";
  if (p.unevaluatedReason === "awaiting_data") return "whyAwaitingData";
  if (p.requires === "connector") return "whyConnector";
  if (p.requires === "order_history") return "whyOrderHistory";
  if (p.unevaluatedReason === "needs_setup") return "whyNeedsSetup";
  return "whyNoData";
}
