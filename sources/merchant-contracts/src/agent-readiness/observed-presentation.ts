/**
 * Lógica de presentación de la columna observada, de los hallazgos vacíos y del
 * escáner externo, compartida por Shopify y la SPA de los cuatro plugins.
 *
 * Misma razón de ser que `probe-presentation.ts`: cada una de estas decisiones
 * se tomaba dos veces, y en al menos una superficie salía una frase falsa
 *. Sin textos: claves y
 * categorías que cada superficie traduce.
 */

// ── Tasa de éxito por herramienta ────────────────────────────────────────────

export type SuccessTone = "success" | "caution" | "critical" | "neutral";

export interface ToolSuccessView {
  /** Tasa sin contar los bloqueos previstos; `null` si no queda nada que medir. */
  readonly effectiveRate: number | null;
  /** Porcentaje redondeado de `effectiveRate` (o de la bruta sin el dato). */
  readonly pct: number | null;
  readonly tone: SuccessTone;
  /** Ausente = no se pudo distinguir (filas antiguas), NO «cero bloqueos». */
  readonly deniedCalls: number | undefined;
}

function toneFor(rate: number): SuccessTone {
  if (rate >= 0.9) return "success";
  if (rate >= 0.7) return "caution";
  return "critical";
}

/**
 * B11 — un bloqueo previsto no es un fallo.
 *
 * `successRate` cuenta como fallida toda llamada que no salió bien, incluidas
 * las que el sistema rechazó a propósito (firma falsificada, sin credenciales).
 * Pintar esa tasa en rojo le receta al comerciante arreglar una protección que
 * funciona. Aquí la tasa se calcula sobre lo que SÍ podía salir bien:
 * `éxitos / (llamadas − denegadas)`. Si todas fueron bloqueos previstos no hay
 * tasa que dar, y el tono es neutro, no un 0 % en rojo.
 */
export function toolSuccessView(tool: {
  readonly calls: number;
  readonly successRate: number;
  readonly deniedCalls?: number | undefined;
}): ToolSuccessView {
  const denied =
    typeof tool.deniedCalls === "number" && tool.deniedCalls > 0
      ? Math.min(tool.deniedCalls, tool.calls)
      : 0;
  const medibles = tool.calls - denied;
  if (medibles <= 0) {
    return {
      effectiveRate: null,
      pct: null,
      tone: "neutral",
      deniedCalls: tool.deniedCalls,
    };
  }
  const exitos = tool.successRate * tool.calls;
  const effectiveRate = Math.min(1, Math.max(0, exitos / medibles));
  return {
    effectiveRate,
    pct: Math.round(effectiveRate * 100),
    tone: toneFor(effectiveRate),
    deniedCalls: tool.deniedCalls,
  };
}

// ── Vacío de la columna observada ────────────────────────────────────────────

export type ObservedEmptyKind = "no_traffic" | "read_failed" | "unknown";

/**
 * U4 — de qué clase es el vacío cuando no hay medición, o `null` si la hay.
 *
 * «No hemos observado tráfico» es una MEDICIÓN; decirlo cuando la lectura
 * falló es justo la mentira que `unavailableReason` existe para evitar. Sin
 * motivo (API anterior) se conserva el texto de siempre; con un motivo que esta
 * versión no conoce, `unknown`: no sabemos qué pasó, y eso no es «no hubo
 * tráfico».
 */
export function observedEmptyKind(observed: {
  readonly quality?: string | undefined;
  readonly unavailableReason?: string | undefined;
}): ObservedEmptyKind | null {
  if (observed.quality !== "unavailable") return null;
  switch (observed.unavailableReason) {
    case undefined:
    case "no_traffic":
      return "no_traffic";
    case "read_failed":
      return "read_failed";
    // A13 (2026-09-26) — `other_deployment_suspected` se retiró del contrato:
    // acusaba al otro despliegue de un tráfico que llegaba a éste. Si una API
    // anterior lo mandara, cae aquí como motivo no reconocido — nunca como «no
    // hubo tráfico», que es otra afirmación.
    default:
      return "unknown";
  }
}

// ── Lista de hallazgos vacía ─────────────────────────────────────────────────

export type FindingsEmptyState =
  | { readonly kind: "has_findings" }
  | { readonly kind: "never_checked" }
  | { readonly kind: "nothing_evaluated"; readonly total: number }
  | {
      readonly kind: "clean_partial";
      readonly evaluated: number;
      readonly total: number;
    }
  | { readonly kind: "clean" };

/**
 * U6 — qué significa una lista de hallazgos vacía.
 *
 * Los hallazgos sólo salen de sondas `incoherent` y del tráfico observado, así
 * que una lista vacía NO implica «todo bien»: puede ser que no se haya
 * comprobado nada (tienda recién conectada), que no se haya podido comprobar
 * ninguna sonda, o que se comprobaran cuatro de diecisiete. Un banner verde de
 * «Nada que arreglar» sólo es verdad en el último caso, el `clean`.
 */
export function findingsEmptyState(input: {
  readonly findingsCount: number;
  readonly coherence: {
    readonly lastRunAt?: string | null | undefined;
    readonly probes: readonly { readonly outcome?: string }[];
  };
}): FindingsEmptyState {
  if (input.findingsCount > 0) return { kind: "has_findings" };
  if (!input.coherence.lastRunAt) return { kind: "never_checked" };
  const total = input.coherence.probes.length;
  const evaluated = input.coherence.probes.filter(
    (p) => p.outcome === "coherent" || p.outcome === "incoherent"
  ).length;
  if (total > 0 && evaluated === 0) return { kind: "nothing_evaluated", total };
  if (evaluated < total) return { kind: "clean_partial", evaluated, total };
  return { kind: "clean" };
}

// ── Escáner externo ──────────────────────────────────────────────────────────

/**
 * Proveedores cuya etiqueta es una NOTA y no un texto.
 *
 * isagentready.com publica `overall_score` y `letter_grade`, y el cliente de la
 * API compone con ellos «B (72/100)». Es el único número /100 del panel, en un
 * panel que no publica ninguno. Decisión del usuario del
 * 2026-09-26: se pinta sólo con sus hallazgos, sin nota ni
 * letra.
 */
export const SCORE_ONLY_HEADLINE_SCANNERS: readonly string[] = Object.freeze([
  "isagentready",
]);

export interface ExternalFindingView {
  readonly id?: string;
  readonly name: string;
  readonly status: string;
  readonly recommendation?: string;
}

function issuesOf(raw: unknown): readonly unknown[] {
  if (raw === null || typeof raw !== "object") return [];
  const sc = (raw as { structuredContent?: unknown }).structuredContent;
  const source = sc !== null && typeof sc === "object" ? sc : (raw as object);
  const issues = (source as { issues?: unknown }).issues;
  return Array.isArray(issues) ? issues : [];
}

/**
 * Los hallazgos del tercero, TAL CUAL: nombre, estado y recomendación suyos.
 *
 * Se descarta a propósito cualquier cifra (`score_impact`, `potential_gain`):
 * es la nota por la puerta de atrás. Una entrada sin nombre o sin estado no se
 * completa con nada inventado: se omite.
 */
function externalFindingsOf(raw: unknown): readonly ExternalFindingView[] {
  return issuesOf(raw).flatMap((item): ExternalFindingView[] => {
    if (item === null || typeof item !== "object") return [];
    const { id, name, status, recommendation } = item as Record<
      string,
      unknown
    >;
    if (typeof name !== "string" || name === "") return [];
    if (typeof status !== "string" || status === "") return [];
    return [
      {
        ...(typeof id === "string" ? { id } : {}),
        name,
        status,
        ...(typeof recommendation === "string" && recommendation !== ""
          ? { recommendation }
          : {}),
      },
    ];
  });
}

export function externalScannerView(e: {
  readonly scannerId: string;
  readonly headline?: string | undefined;
  readonly raw?: unknown;
}): {
  readonly headline: string | undefined;
  readonly findings: readonly ExternalFindingView[];
} {
  const soloNota = SCORE_ONLY_HEADLINE_SCANNERS.includes(e.scannerId);
  return {
    headline: soloNota ? undefined : e.headline,
    findings: soloNota ? externalFindingsOf(e.raw) : [],
  };
}

// ── Vencidos sin enviar (A5) ─────────────────────────────────────────────────

/** Afirmaciones sobre las que el reconciliador cuenta vencidos sin enviar. */
export const OVERDUE_CLAIM_IDS: readonly string[] = Object.freeze([
  "shipping_eta",
]);

export type ClaimOverdueView =
  | { readonly kind: "not_measured" }
  | { readonly kind: "none" }
  | { readonly kind: "some"; readonly count: number };

/**
 * A5 — cuántos pedidos vencidos siguen sin enviar.
 *
 * El dato existe porque una tienda que deja de enviar salía «cumple el 100 %»:
 * la tasa sólo miraba pedidos ya enviados. Ya entra en la tasa del servidor,
 * pero si la pantalla no lo enseña el comerciante no sabe por qué su tasa es la
 * que es. Tres casos, y el primero NO es el segundo:
 *
 *  - `not_measured`: el campo no viaja (el reconciliador no los contó, bandera
 *    `CLAIM_SHIPPING_COUNT_OVERDUE`). Decir «ninguno» sería el verde falso.
 *  - `none`: se contaron y son cero.
 *  - `some`: se contaron y hay `count`.
 *
 * `null` para las afirmaciones en las que el concepto no existe.
 */
export function claimOverdueView(row: {
  readonly claimId: string;
  readonly overdueUnshippedCount?: number | undefined;
}): ClaimOverdueView | null {
  if (!OVERDUE_CLAIM_IDS.includes(row.claimId)) return null;
  const n = row.overdueUnshippedCount;
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0) {
    return { kind: "not_measured" };
  }
  return n === 0 ? { kind: "none" } : { kind: "some", count: n };
}

// ── Contra qué promesa se midió ──────────────────────────────────────────────

export type ClaimPromiseBasisView = {
  readonly kind: "at_order" | "current" | "mixed" | "unknown";
};

/**
 * Contra qué plazo prometido se juzgó el cumplimiento del envío.
 *
 * Decisión del usuario (2026-09-26): se pinta. La fila le dice al comerciante
 * que incumple, y tiene derecho a saber contra qué promesa — la que quedó
 * congelada en cada pedido (`at_order`), la que declara HOY (`current`, que un
 * cambio reciente de plazo contamina hacia atrás) o ambas (`mixed`) — para
 * corregirla o discutirla.
 *
 * Con la fila medida (`state: "observed"`) y sin base legible, `unknown`: se
 * dice que no lo sabemos, no se inventa. Sin medición no hay comparación de la
 * que hablar y devuelve `null`, igual que fuera del plazo de envío.
 */
export function claimPromiseBasisView(row: {
  readonly claimId: string;
  readonly state?: string | undefined;
  readonly promiseBasis?: string | null | undefined;
}): ClaimPromiseBasisView | null {
  if (!OVERDUE_CLAIM_IDS.includes(row.claimId)) return null;
  const b = row.promiseBasis;
  if (b === "at_order" || b === "current" || b === "mixed") return { kind: b };
  if (typeof b === "string") return { kind: "unknown" };
  return row.state === "observed" ? { kind: "unknown" } : null;
}

// ── Bloques que no se pudieron leer ──────────────────────────────────────────

/** Los bloques del snapshot que se leen de una ejecución guardada. */
export type ReadableBlock = "external" | "coherence" | "claims";

/**
 * ¿no se pudo LEER este bloque?
 *
 * Con la base fallando, coherencia y afirmaciones salían con `lastRunAt: null`
 * y el externo vacío, y las dos superficies pintaban «todavía no lo hemos
 * comprobado». Si el bloque viene en `unreadBlocks`, lo que toca decir es «no
 * lo hemos podido leer ahora; el fallo es nuestro». Tolerante: sin el campo
 * (API anterior) o con valores que no conoce, el bloque se da por leído y la
 * pantalla se comporta como siempre.
 */
export function isBlockUnread(
  snapshot: { readonly unreadBlocks?: readonly string[] | undefined },
  block: ReadableBlock
): boolean {
  return (
    Array.isArray(snapshot.unreadBlocks) &&
    snapshot.unreadBlocks.includes(block)
  );
}

// ── Canal WebMCP (T100h / T100i) ─────────────────────────────────────────────

/**
 * Plataformas SIN bridge WebMCP. Copia deliberada de la de
 * `@agenticmcpstores/shared/agent-readiness` (`webMcpChannelApplies`): este
 * paquete no depende de `shared`. Lista de exclusión: sólo se dice «no aplica»
 * donde está comprobado que no hay bridge.
 */
const PLATFORMS_WITHOUT_WEBMCP_BRIDGE: readonly string[] = ["ODOO", "WIX"];

/** `false` ⇒ el panel dice «no aplica», nunca un 0 (se leería como medición). */
export function webMcpChannelApplies(
  platform: string | null | undefined
): boolean {
  if (typeof platform !== "string") return true;
  return !PLATFORMS_WITHOUT_WEBMCP_BRIDGE.includes(
    platform.trim().toUpperCase()
  );
}
