/**
 * Dashboard Agent-Friendly — el panel del comerciante.
 *
 * REGLA DEL PRODUCTO: tres columnas, nunca un número.
 *
 *   EXTERNO      lo que dice un tercero neutral (F3, aún sin construir)
 *   COHERENCIA   lo declarado frente a lo que responde de verdad
 *   OBSERVADO    lo que hemos visto pasar por nuestro endpoint
 *
 * No se promedian ni se combinan, y no existe puntuación global. El número
 * comoditizado lo pone un tercero; nosotros aportamos hechos observados.
 *
 * TRES DISTINCIONES QUE LA INTERFAZ TIENE QUE SOSTENER, y son el producto:
 *
 *  1. **«aún no lo construimos» ≠ «lo medimos y da cero»**. La columna externa
 *     sigue pendiente y se rotula como tal; el bloque observado sin tráfico dice
 *     «no hemos observado nada», nunca un 0.
 *  2. **«no se ha comprobado nunca» ≠ «se comprobó y salió limpio»**. Sin esta
 *     distinción, una tienda recién conectada se vería igual que una impecable.
 *  3. **«no se pudo comprobar» ≠ «está bien»**. Las sondas no evaluadas se
 *     cuentan APARTE: un «0 problemas» sobre quince comprobaciones de las que
 *     doce no se pudieron hacer se leería como aprobado.
 *
 * T230 (2026-08-20) — esta página decía «Todavía no disponible» en la columna de
 * coherencia mientras el backend llevaba tres fases calculando quince sondas y
 * redactando una receta por cada incoherencia. Computado y no enseñado.
 */

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../lib/apiClient.js";
import { useT, useLocale } from "../lib/i18n.js";
import {
  PlatformIncidents,
  ProbeRow,
  splitByScope,
  RecentChanges,
  UnevaluatedGroups,
} from "../components/CoherenceProbes.js";
import { RecheckButton } from "../components/RecheckButton.js";
import { FindingItem, FindingsEmpty } from "../components/FindingItem.js";
import { ExternalScanners } from "../components/ExternalScanners.js";
import { UnreadOr } from "../components/UnreadBlockNotice.js";
import { ObservedColumn } from "../components/ObservedColumn.js";
import {
  claimOverdueView,
  claimPromiseBasisView,
  findingsEmptyState,
  merchantIncoherenceCount,
  platformIncidentTotal,
  type ClaimOverdueView,
} from "@agenticmcpstores/merchant-contracts";
import "../styles/agent-readiness.css";

const ObservedAgentSchema = z.object({
  agentId: z.string(),
  provider: z.string().optional(),
  verificationStatus: z.string().optional(),
  calls: z.number(),
});

const ToolOutcomeSchema = z.object({
  tool: z.string(),
  calls: z.number(),
  successRate: z.number(),
  /**
   * 0.3 — de las fallidas, cuántas fueron un BLOQUEO PREVISTO: el sistema
   * rechazando lo que debe rechazar (firma falsificada, sin credenciales), no
   * una avería. Sin esta separación, el panel le recetaba al comerciante
   * arreglar una protección que funciona.
   *
   * Ausente = no se pudo distinguir (filas anteriores a la Fase 0). NO es
   * «cero bloqueos».
   */
  deniedCalls: z.number().optional(),
  p95Ms: z.number().optional(),
  avgResponseBytes: z.number().optional(),
  avgEstimatedTokens: z.number().optional(),
  /**
   * Por qué fallaron las llamadas de esta herramienta. Opcional: las filas
   * anteriores a 2026-08-25 no guardaban el motivo, y su ausencia significa
   * «no capturado», no «sin fallos».
   */
  errorBreakdown: z
    .array(z.object({ code: z.string(), count: z.number() }))
    .optional(),
  /** Búsquedas que no devolvieron nada. Ausente = no medido, no «ninguna». */
  zeroResultCalls: z.number().optional(),
});

const ExternalScannerResultSchema = z.object({
  scannerId: z.string(),
  scannedAt: z.string(),
  sourceUrl: z.string(),
  headline: z.string().optional(),
  /** CRUDO. No se valida ni se recorta: es el informe del tercero. */
  raw: z.unknown(),
});

const CoherenceProbeSchema = z.object({
  probeId: z.string(),
  layer: z.string(),
  /**
   * `.catch("unknown")`: un resultado que esta versión del panel no
   * conoce degrada SU FILA (se pinta «estado no reconocido»), no la pantalla.
   * El bundle viaja dentro de plugins que el comerciante actualiza cuando
   * quiere; un `z.enum` estricto convertía una categoría nueva de la API en
   * «No hemos podido cargar los datos» para todos los plugins anteriores.
   */
  outcome: z
    .enum([
      "coherent",
      "incoherent",
      "not_evaluated",
      // T3.4 (2026-11-11) — configurado así por el comercio; informativo.
      "merchant_decision",
      "unknown",
    ])
    .catch("unknown"),
  quality: z.string(),
  declared: z.string().optional(),
  observed: z.string().optional(),
  /**
   * Código estable del texto observado. El texto ya llega compuesto, pero la
   * fila lo necesita para elegir su explicación: «tu conexión no da acceso de
   * lectura» o «no aplica en tu plataforma» no se deducen de `requires`
   * (2026-09-15). Estaba renunciado y Zod lo borraba.
   */
  observedCode: z.string().optional(),
  /**
   * Qué mira la sonda, dicho para el comerciante, ya en su idioma. Lo compone
   * la API: «C1» a secas no significa nada para quien tiene la tienda.
   */
  detects: z.string().optional(),
  /** Qué le hace falta a la sonda para poder medir. Explica el «sin comprobar». */
  requires: z
    .enum(["connector", "order_history", "none"])
    .optional()
    .catch(undefined),
  /**
   * De quién es el fallo. `platform` = nuestro, `store` = del comerciante.
   *
   * Opcional porque este bundle viaja dentro de plugins que el comerciante
   * actualiza por su cuenta y puede hablar con una API anterior. Sin el dato,
   * la sonda se pinta donde siempre — en la lista del comerciante — que es
   * exactamente el comportamiento de antes.
   */
  scope: z.enum(["platform", "store"]).optional().catch(undefined),
  /**
   * G7 — de qué clase es el vacío de una `not_evaluated`, que es lo que decide
   * si el comerciante tiene que hacer algo (`needs_setup`), no tiene nada que
   * hacer (`not_applicable`), sólo cabe esperar (`awaiting_data`) o la
   * comprobación falló por nuestra parte (`check_failed`).
   *
   * Opcional, y por la misma razón que `scope`: con una API anterior no llega
   * y la lista de «sin comprobar» se pinta plana, como antes.
   */
  // Desconocido ⇒ `undefined` ⇒ la fila va a «sin clasificar», que es
  // exactamente cómo se pintaba con una API anterior.
  unevaluatedReason: z
    .enum(["not_applicable", "needs_setup", "awaiting_data", "check_failed"])
    .optional()
    .catch(undefined),
  /** P2 — desde cuándo lleva así. Ausente si está bien o sin registro. */
  since: z.string().optional(),
  checkedAt: z.string(),
});

const ClaimRowSchema = z.object({
  claimId: z.string(),
  verifiability: z
    .enum(["observable", "corroborable", "unverifiable", "unknown"])
    .catch("unknown"),
  state: z
    .enum([
      // `not_assessed` es el estado en el que nace una afirmación: nadie la ha
      // mirado. No significa que el comerciante no la declare (C-1).
      "not_assessed",
      "declared",
      "corroborated",
      "observed",
      "insufficient_data",
      "unverifiable",
      // un estado que esta versión no conoce: la fila lo dice en vez de
      // tumbar el panel.
      "unknown",
    ])
    .catch("unknown"),
  declared: z.string().nullable(),
  observed: z.string().nullable(),
  sampleSize: z.number().nullable(),
  complianceRate: z.number().nullable(),
  windowDays: z.number().nullable(),
  measurementBasis: z.enum(["upstream", "ingest"]).nullable().catch(null),
  /**
   * Distribución real de horas. La API los sirve desde el 2026-09-01 y este
   * esquema no los declaraba: Zod los descartaba en silencio, así que el dato
   * llegaba al panel y se tiraba. Van los dos o ninguno — la mediana sola se
   * lee como «lo normal» y el p90 solo parece un caso extremo.
   */
  p50Hours: z.number().nullable(),
  p90Hours: z.number().nullable(),
  /** Contra qué promesa se comparó: cambia lo que significa la tasa. */
  promiseBasis: z.enum(["at_order", "current", "mixed"]).nullable().catch(null),
  /**
   * A5 — pedidos vencidos y sin enviar, ya contados en `complianceRate`.
   * Declarado para que Zod no lo descarte; hoy el texto `observed` que compone
   * la API es lo que se pinta. Ausente = no se contó, NO cero.
   */
  overdueUnshippedCount: z.number().optional(),
  assessedAt: z.string().nullable(),
});

const FindingSchema = z.object({
  id: z.string(),
  layer: z.string(),
  title: z.string(),
  severity: z
    .enum(["critical", "high", "medium", "low", "unknown"])
    .catch("unknown"),
  observedImpact: z
    .object({
      quality: z.string(),
      window: z.string(),
      agentsAffected: z.number().optional(),
      failedCalls: z.number().optional(),
      abandonedCartsCents: z.number().optional(),
    })
    .nullable(),
  prescription: z.object({
    what: z.string(),
    how: z.string(),
    effort: z.enum(["low", "medium", "high", "unknown"]).catch("unknown"),
    risk: z.enum(["low", "medium", "high", "unknown"]).catch("unknown"),
    owner: z
      .enum([
        "business",
        "marketing",
        "frontend",
        "backend",
        "security",
        "unknown",
      ])
      .catch("unknown"),
    dependsOn: z.array(z.string()),
    specUrl: z.string().optional(),
    /**
     * regla sugerida, sólo con
     * `READINESS_RULE_SUGGESTIONS_ENABLED` y la regla ausente u OFF. El texto
     * ya llega compuesto por el servidor en el idioma del panel.
     */
    suggestedRule: z
      .object({
        ruleCode: z.string(),
        mode: z.literal("observe"),
        params: z.record(z.unknown()),
        explanation: z.string(),
      })
      .optional(),
    /** La sugerencia no se pudo comprobar (avería de lectura), no ausencia. */
    suggestionUnreadable: z.boolean().optional(),
  }),
});

const SnapshotSchema = z.object({
  storeId: z.string(),
  platform: z.string(),
  generatedAt: z.string(),
  external: z.array(ExternalScannerResultSchema),
  coherence: z.object({
    probes: z.array(CoherenceProbeSchema),
    lastRunAt: z.string().nullable(),
    incoherenceCount: z.number(),
    /**
     * Desglose de `incoherenceCount` por ámbito. Lo emite el servidor: si esta
     * UI lo recalculara, el número del panel dependería de por dónde se leyera
     * —que es justo lo que `coherence-run.store.ts` prohíbe.
     *
     * Opcionales por la misma razón que `scope`: con una API anterior no
     * llegan, y entonces se usa `incoherenceCount` como siempre.
     */
    merchantIncoherenceCount: z.number().optional(),
    platformIncidentCount: z.number().optional(),
    /**
     * P1 — ¿hay un barrido corriendo ahora? Viene del servidor y no de un
     * booleano local para que siga siendo cierto tras recargar o al abrir el
     * panel en otra pestaña. Opcional: API anterior no lo manda.
     */
    refreshing: z.boolean().optional(),
    /**
     * 0.10 — esta tienda ya no entra en el barrido nocturno: lo que se ve es la
     * última ejecución y no va a cambiar sola. Sin este dato, una fila
     * congelada hace nueve días se pinta igual que una de esta madrugada.
     * Opcional y sólo presente cuando es cierto.
     */
    outOfNightlySweep: z.boolean().optional(),
    /** P2 — qué ha cambiado, del más reciente al más antiguo. */
    recentChanges: z
      .array(
        z.object({
          probeId: z.string(),
          fromOutcome: z.string().nullable(),
          toOutcome: z.string(),
          changedAt: z.string(),
          detects: z.string().optional(),
        })
      )
      .optional(),
  }),
  claims: z
    .object({
      rows: z.array(ClaimRowSchema),
      lastRunAt: z.string().nullable(),
    })
    // Opcional a propósito: este bundle viaja dentro de plugins que el
    // comerciante actualiza por su cuenta, así que puede hablar con una API
    // anterior al bloque `claims`. Si fuera requerido, el parse fallaría y la
    // página entera —incluidas las tres columnas que sí funcionan— se caería
    // a la pantalla de error por una sección que aún no existe al otro lado.
    .optional()
    .default({ rows: [], lastRunAt: null }),
  observed: z.object({
    // La ventana la elige esta pantalla (`ventana`); la que viene de vuelta
    // no se pinta, así que una nueva no tiene por qué romper nada.
    window: z.enum(["24h", "7d", "30d", "unknown"]).catch("unknown"),
    quality: z
      .enum(["measured", "declared", "proxy", "unavailable", "unknown"])
      .catch("unknown"),
    /**
     * 0.4 — de qué clase es el vacío cuando `quality` es `unavailable`: no hubo
     * tráfico (una MEDICIÓN) o la lectura falló (no sabemos, y no es cosa
     * suya). Pedían acciones opuestas y se pintaban igual. Opcional: con una
     * API anterior no llega y el panel dice «no hemos observado nada» como
     * siempre. (A13, 2026-09-26: el tercer valor, «el otro despliegue», se
     * retiró del contrato.)
     */
    unavailableReason: z
      .enum(["no_traffic", "read_failed"])
      .or(z.string())
      .optional(),
    // G18 (2026-09-03) — huella opaca del despliegue que sirvió el dato (hash
    // de `DATABASE_URL`, nunca el host ni el nombre del servicio). Cierra la
    // renuncia declarada en `tres-copias-del-contrato.test.ts`: mientras haya
    // dos bases, «sin tráfico» y «tus agentes entran por el otro despliegue»
    // se veían iguales aquí. Ausente = el servidor no pudo derivarla.
    deployment: z.string().optional(),
    agents: z.array(ObservedAgentSchema),
    agentIdentifiers: z.number().optional(),
    verifiedAgents: z.number().optional(),
    toolOutcomes: z.array(ToolOutcomeSchema),
    callsByStage: z
      .array(
        z.object({
          stage: z
            .enum(["search", "detail", "cart", "checkout", "unknown"])
            .catch("unknown"),
          tool: z.string(),
          calls: z.number(),
          failed: z.number(),
        })
      )
      .optional(),
    // Aquí NO van `receiptsIssued` ni `callsWithoutReceipt`: el contrato los
    // retiró porque nadie los escribió nunca —la API entera no los menciona—
    // y la segunda cifra no se puede calcular con honestidad (un comprobante
    // se emite por checkout y aquí se cuentan LLAMADAS a herramientas). Esta
    // copia siguió declarándolos, y como Zod descarta en silencio lo que no
    // reconoce, era una promesa que ningún error habría delatado. Lo ata
    // `packages/shared/src/agent-readiness/__tests__/tres-copias-del-contrato.test.ts`.
  }),
  findings: z.array(FindingSchema),
  unreadBlocks: z.array(z.string()).optional(), // string: tolerante
});

type Snapshot = z.infer<typeof SnapshotSchema>;
type Ventana = "24h" | "7d" | "30d";
type ClaimRow = Snapshot["claims"]["rows"][number];

/** Las seis frases de estado, tal y como las trae el fichero de idiomas. */
interface CopiaEstadosClaim {
  readonly stateNeverChecked: string;
  readonly stateInsufficient: string;
  readonly stateUnverifiable: string;
  readonly stateNotDeclared: string;
  readonly stateDeclared: string;
  readonly stateCorroborated: string;
  readonly stateObserved: string;
  readonly stateUnknown: string;
}

/**
 * La frase genérica de cada estado. Se usa SÓLO cuando el motor no dejó un
 * texto propio: `r.observed` gana siempre que exista, porque es lo que el
 * comerciante puede accionar (I-3).
 *
 * Las cuatro que no son un aprobado dicen cosas distintas a propósito, y
 * `not_assessed` es la única que habla de nosotros y no de la tienda.
 */
function textoDeEstado(r: ClaimRow, c: CopiaEstadosClaim): string {
  switch (r.state) {
    case "not_assessed":
      return c.stateNeverChecked;
    case "insufficient_data":
      return c.stateInsufficient;
    case "unverifiable":
      return c.stateUnverifiable;
    case "corroborated":
      return c.stateCorroborated;
    case "observed":
      return c.stateObserved;
    case "declared":
      // Sólo aquí se puede afirmar que no lo declara: hay una evaluación
      // detrás que ha leído el campo.
      return r.declared === null ? c.stateNotDeclared : c.stateDeclared;
    case "unknown":
      // un estado que la API ya emite y este bundle aún no conoce.
      return c.stateUnknown;
  }
}

function OverdueLine({
  c,
  v,
}: {
  c: {
    readonly overdueSome: string;
    readonly overdueNone: string;
    readonly overdueNotMeasured: string;
  };
  v: ClaimOverdueView | null;
}): React.ReactElement | null {
  if (v === null) return null;
  const texto =
    v.kind === "some"
      ? c.overdueSome.replace("{n}", String(v.count))
      : v.kind === "none"
        ? c.overdueNone
        : c.overdueNotMeasured;
  return (
    <p data-overdue={v.kind}>
      <small>{texto}</small>
    </p>
  );
}

function PromiseBasisLine({
  c,
  v,
}: {
  c: {
    readonly basisAtOrder: string;
    readonly basisCurrent: string;
    readonly basisMixed: string;
    readonly basisUnknown: string;
  };
  v: ReturnType<typeof claimPromiseBasisView>;
}): React.ReactElement | null {
  if (v === null) return null;
  const texto = {
    at_order: c.basisAtOrder,
    current: c.basisCurrent,
    mixed: c.basisMixed,
    unknown: c.basisUnknown,
  }[v.kind];
  return (
    <p data-promise-basis={v.kind}>
      <small>{texto}</small>
    </p>
  );
}

const AgentReadiness = (): React.ReactElement => {
  const t = useT();
  const c = t.agentReadiness;
  const [ventana, setVentana] = React.useState<Ventana>("7d");

  // El idioma viaja a la API porque el diagnóstico se compone allí: las sondas
  // guardan códigos neutros y el texto se escribe al servir. Va en la clave de
  // caché, o cambiar de idioma seguiría enseñando el texto anterior.
  const locale = useLocale();

  const query = useQuery<Snapshot>({
    queryKey: ["agent-readiness", ventana, locale],
    queryFn: (): Promise<Snapshot> =>
      apiClient.get(
        `/v1/embed/agent-readiness/overview?window=${ventana}&lang=${locale}`,
        SnapshotSchema
      ) as Promise<Snapshot>,
    // Polling en vez de SSE: el resto del panel ya funciona así. Mientras hay
    // un barrido en curso se sondea más a menudo — un botón cuyo resultado
    // tarda hasta 30 s en aparecer se siente roto aunque haya funcionado.
    refetchInterval: (q) =>
      (q.state.data as Snapshot | undefined)?.coherence.refreshing === true
        ? 5_000
        : 30_000,
    placeholderData: (prev: Snapshot | undefined) => prev,
  });

  const snap = query.data;

  // Se cuenta aquí y no en el servidor a propósito: `incoherenceCount` ya
  // excluye las no evaluadas por diseño, y esta cifra es la otra mitad de la
  // misma frase.
  //
  // Las que NO aplican a la plataforma no están pendientes de nada: se cuentan
  // aparte, o el «N sin veredicto» crece con sondas que nunca lo tendrán.
  const sinVeredicto =
    snap?.coherence.probes.filter((p) => p.outcome === "not_evaluated") ?? [];
  const noAplican = sinVeredicto.filter(
    (p) => p.unevaluatedReason === "not_applicable"
  ).length;
  const sinComprobar = sinVeredicto.length - noAplican;

  // P8 — quién arregla cada fila. El reparto es LOCAL (mirar `scope`, que ya
  // viene resuelto del catálogo) pero el NÚMERO no: ese lo emite el servidor.
  // Repartir aquí no reinterpreta nada; recontar aquí sí lo haría.
  const porAmbito = splitByScope(snap?.coherence.probes ?? []);

  // G7 — las suyas, partidas en dos: las que se pudieron comprobar y las que
  // no. Las segundas son la mayoría (nueve a trece por tienda en producción) y
  // van agrupadas por lo que las desbloquea, porque «no aplica», «te falta
  // configurar» y «aún no hay datos» piden acciones opuestas.
  const evaluadasSuyas = porAmbito.merchant.filter(
    (p) => p.outcome !== "not_evaluated"
  );
  const sinComprobarSuyas = porAmbito.merchant.filter(
    (p) => p.outcome === "not_evaluated"
  );

  // Su cifra, no el total. Con una API anterior no llega el desglose y se
  // vuelve al total de siempre — mismo comportamiento que antes de este cambio,
  // que es lo correcto: sin `scope` tampoco hay tira de plataforma que lo
  // explique, así que esconder parte del total dejaría un número sin cuadrar.
  //
  // La regla vive en `merchantIncoherenceCount` (`merchant-contracts`),
  // compartida con Shopify, que sumaba las de plataforma al número del
  // comerciante (A8).
  const incoherenciasSuyas = snap
    ? merchantIncoherenceCount(snap.coherence)
    : 0;
  const vacioDeHallazgos = snap
    ? findingsEmptyState({
        findingsCount: snap.findings.length,
        coherence: snap.coherence,
      })
    : null;

  return (
    <div className="amcp-agent-readiness">
      <header>
        <h1>{c.title}</h1>
        <p>{c.subtitle}</p>
      </header>

      <div role="group" aria-label={c.windowLabel}>
        {(["24h", "7d", "30d"] as const).map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={ventana === w}
            onClick={() => setVentana(w)}
          >
            {c.windows[w]}
          </button>
        ))}
      </div>

      {/* P1 — el único control que hace algo además de cambiar la ventana. Va
          aquí arriba, junto a los de ventana, y no dentro de la columna de
          coherencia: re-comprobar refresca el diagnóstico entero. */}
      <RecheckButton c={c} refreshing={snap?.coherence.refreshing === true} />

      {query.isError && <p role="alert">{c.error}</p>}

      <section aria-labelledby="ar-columnas">
        <h2 id="ar-columnas">{c.columnsTitle}</h2>

        {/* Columna 1 — lo que dice un tercero neutral, TAL CUAL lo publica. */}
        <article aria-labelledby="ar-externo">
          <h3 id="ar-externo">{c.external.title}</h3>

          {query.isLoading && <p>{c.loading}</p>}

          <UnreadOr c={c} snap={snap} block="external">
            {snap && <ExternalScanners c={c} external={snap.external} />}
          </UnreadOr>

          <small>{c.external.hint}</small>
        </article>

        {/* Columna 2 — coherencia. Lo declarado frente a lo que responde. */}
        <article aria-labelledby="ar-coherencia">
          <h3 id="ar-coherencia">{c.coherence.title}</h3>

          {query.isLoading && <p>{c.loading}</p>}

          <UnreadOr c={c} snap={snap} block="coherence">
            {snap && snap.coherence.lastRunAt === null && (
              <div role="status">
                {/* «Comprobándose ahora» no es lo mismo que comprobado y limpio,
                  y tampoco es «aún no le ha tocado»: abrir esta página dispara
                  el barrido en segundo plano, y el sondeo de 30 s de arriba
                  traerá el resultado sin que el comerciante recargue. */}
                <p>{c.coherence.checking}</p>
                <small>{c.coherence.checkingHint}</small>
              </div>
            )}
          </UnreadOr>

          {snap && snap.coherence.lastRunAt !== null && (
            <>
              {/* La fecha es la de la COMPROBACIÓN, no la de ahora: un «todo
                  bien» de hace tres días tiene que verse como de hace tres
                  días. */}
              <p>
                <small>
                  {c.coherence.checkedAt.replace(
                    "{fecha}",
                    new Date(snap.coherence.lastRunAt).toLocaleString()
                  )}
                </small>
              </p>

              {/* 0.10 — la fecha sola no basta cuando NADIE va a volver a
                  mirar. Una fila congelada tiene exactamente la misma forma que
                  una de esta madrugada, y en producción hubo dos tiendas
                  sirviendo un diagnóstico de nueve días atrás sin decirlo. */}
              {snap.coherence.outOfNightlySweep === true && (
                <p role="status">
                  <small>{c.coherence.outOfSweep}</small>
                </p>
              )}

              {/* El número que se le enseña al comerciante es EL SUYO: el
                  desglose lo emite el servidor (`merchantIncoherenceCount`) y
                  esta UI no lo recalcula, o el número del panel dependería de
                  por dónde se leyera. Con una API anterior no llega el
                  desglose y se usa el total de siempre, que es el
                  comportamiento previo a este cambio. */}
              <p>
                {incoherenciasSuyas > 0
                  ? c.coherence.incoherences.replace(
                      "{n}",
                      String(incoherenciasSuyas)
                    )
                  : c.coherence.clean}
              </p>

              {/* Aparte, y siempre visible cuando las hay: sin esto, un «0
                  problemas» sobre una lista que no se pudo mirar se lee como
                  aprobado. */}
              {sinComprobar > 0 && (
                <p>
                  <strong>
                    {c.coherence.notEvaluated.replace(
                      "{n}",
                      String(sinComprobar)
                    )}
                  </strong>
                </p>
              )}
              {noAplican > 0 && (
                <p>
                  <small>
                    {c.coherence.notApplicableCount.replace(
                      "{n}",
                      String(noAplican)
                    )}
                  </small>
                </p>
              )}

              <p>
                {c.coherence.total.replace(
                  "{n}",
                  String(snap.coherence.probes.length)
                )}
              </p>
              {/* Sólo las suyas. Las nuestras van en su propia tira, debajo.
                  Y las que no se pudieron comprobar van APARTE, agrupadas por
                  lo que las desbloquea (G7): mezcladas con las evaluadas eran
                  la mitad de la lista y todas se leían igual. */}
              <ul>
                {evaluadasSuyas.map((p) => (
                  <ProbeRow key={p.probeId} c={c} p={p} />
                ))}
              </ul>

              <UnevaluatedGroups c={c} probes={sinComprobarSuyas} />

              <PlatformIncidents
                c={c}
                probes={porAmbito.platform}
                count={platformIncidentTotal(snap.coherence)}
              />

              <RecentChanges
                c={c}
                cambios={snap.coherence.recentChanges ?? []}
              />
            </>
          )}

          <small>{c.coherence.hint}</small>
        </article>

        {/* Columna 3 — observado. */}
        <ObservedColumn
          c={c}
          observed={snap?.observed}
          loading={query.isLoading}
          platform={snap?.platform}
        />
      </section>

      {/* Cuarta pieza, y NO una cuarta columna: las tres de arriba son un eje
          de «quién lo dice» y esto es un corte transversal de las tres,
          indexado por afirmación. Sin puntuación, por la misma razón que el
          snapshot entero no la tiene. */}
      <section aria-labelledby="ar-afirmaciones">
        <h2 id="ar-afirmaciones">{c.claims.title}</h2>
        <p>{c.claims.hint}</p>

        {query.isLoading && <p>{c.loading}</p>}

        <UnreadOr c={c} snap={snap} block="claims">
          {snap && snap.claims.lastRunAt === null && (
            <div>
              <p>{c.claims.neverRun}</p>
              <small>{c.claims.neverRunHint}</small>
            </div>
          )}
        </UnreadOr>

        {snap && snap.claims.lastRunAt !== null && (
          <p>
            <small>
              {c.claims.lastRunAt.replace(
                "{fecha}",
                new Date(snap.claims.lastRunAt).toLocaleString()
              )}
            </small>
          </p>
        )}

        {snap && snap.claims.rows.length > 0 && (
          <ul>
            {snap.claims.rows.map((r) => (
              <li key={r.claimId}>
                <h3>
                  {c.claims.claimNames[
                    r.claimId as keyof typeof c.claims.claimNames
                  ] ?? r.claimId}
                </h3>

                {r.declared !== null && (
                  <p>
                    {c.claims.youPromise}: <strong>{r.declared}</strong>
                  </p>
                )}

                {/* El texto del estado, y sólo uno: los cuatro que no son
                    aprobado dicen cosas distintas a propósito.

                    `not_assessed` NO dice nada del comerciante: dice que nadie
                    lo ha mirado. «No lo declaras en ningún sitio» sólo lo
                    puede afirmar el reconciliador, que sí ha leído el campo
                    (C-1).

                    Cuando el motor dejó un texto propio en `observed`, manda
                    ése — en CUALQUIER estado, no sólo en `observed` (I-3). Un
                    plazo de envío ilegible sale como `declared` con
                    «No entendemos el plazo que has escrito…», que es la frase
                    accionable; el genérico del estado la perdía. */}
                <p>{r.observed ?? textoDeEstado(r, c.claims)}</p>

                {/* Cuando se mide con un sustituto se dice AQUÍ, no en una
                    nota al pie que nadie lee. */}
                {r.measurementBasis !== null && (
                  <p>
                    <small>
                      {r.measurementBasis === "ingest"
                        ? c.claims.basisIngest
                        : c.claims.basisUpstream}
                    </small>
                  </p>
                )}

                {/* A5 — vencidos sin enviar. Ya entran en la tasa del servidor;
                    sin esta línea el comerciante no sabe por qué su tasa es la
                    que es. «No se contaron» se dice como tal, nunca como 0. */}
                <OverdueLine c={c.claims} v={claimOverdueView(r)} />

                {/* Contra qué promesa se juzgó: sin esto la fila dice que
                    incumple sin decir contra qué. */}
                <PromiseBasisLine c={c.claims} v={claimPromiseBasisView(r)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {snap && (
        <section aria-labelledby="ar-hallazgos">
          <h2 id="ar-hallazgos">{c.findings.title}</h2>
          <small>{c.findings.hint}</small>

          {vacioDeHallazgos !== null &&
          vacioDeHallazgos.kind !== "has_findings" ? (
            <FindingsEmpty c={c} estado={vacioDeHallazgos} />
          ) : (
            <ol>
              {/* SIN reordenar: el orden lo decide `compareFindings` en el
                  servidor —el impacto medido manda sobre la severidad—, y
                  reordenar aquí publicaría un segundo criterio. */}
              {snap.findings.map((f) => (
                <FindingItem key={f.id} c={c} f={f} />
              ))}
            </ol>
          )}
        </section>
      )}

      {snap && (
        <footer>
          <small>
            {c.generatedAt.replace(
              "{fecha}",
              new Date(snap.generatedAt).toLocaleString()
            )}
          </small>
        </footer>
      )}
    </div>
  );
};

export default AgentReadiness;
