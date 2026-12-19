/**
 * Las filas de la columna de coherencia, separadas por a quién le toca
 * arreglarlas.
 *
 * Extraído de `pages/AgentReadiness.tsx`, que ya pasaba del límite de tamaño
 * del repositorio. Aquí vive lo que cambia con P6 y P8:
 *
 *  - **P6 — `declared` se pinta.** La columna se vende como «lo que anuncias
 *    frente a lo que respondes» y sólo enseñaba la segunda mitad. El dato
 *    viajaba en el contrato desde el principio; la app de Shopify sí lo pinta,
 *    esta SPA no. La premisa comercial de la columna era invisible en cuatro de
 *    los cinco hosts.
 *  - **P8 — de quién es el fallo.** C6, C9, C11 y C13 son averías NUESTRAS
 *    (registro de capacidades, metadatos OAuth, snapshot de reglas, una URL que
 *    publicamos rota). Salían mezcladas con las del comerciante y contadas
 *    dentro de su «tienes N incoherencias». Van aparte, con enlace a nuestro
 *    estado, que es lo único que él puede hacer con ellas.
 *
 * Compatibilidad hacia atrás, que aquí no es teórica: este bundle viaja
 * compilado DENTRO de los plugins de WooCommerce, PrestaShop, Magento y Odoo, y
 * el comerciante los actualiza cuando quiere. Una API anterior no manda `scope`
 * ni `declared`; sin ellos, la lista se pinta exactamente como antes.
 */

import React from "react";

import {
  UNEVALUATED_ORDER,
  groupByUnevaluatedReason as groupCompartido,
  splitByScope as splitByScopeCompartido,
  whyNotCheckedKey,
  type UnevaluatedReasonValue,
} from "@agenticmcpstores/merchant-contracts";

import type { Translations } from "../lib/i18n.js";
import { RemediationHint } from "./FindingItem.js";

/** URL pública del estado de la plataforma. No es una ruta interna. */
const STATUS_URL = "https://trusteed.xyz/status";

export interface ProbeView {
  readonly probeId: string;
  /** `unknown` = la API mandó un resultado que esta versión no conoce. */
  readonly outcome:
    | "coherent"
    | "incoherent"
    | "not_evaluated"
    | "merchant_decision"
    | "unknown";
  readonly quality: string;
  readonly declared?: string | undefined;
  readonly observed?: string | undefined;
  readonly detects?: string | undefined;
  readonly requires?: "connector" | "order_history" | "none" | undefined;
  /**
   * Código del resultado. Dice por qué no se pudo leer la tienda en vivo, que
   * `requires` no dice. Ausente con una API anterior.
   */
  readonly observedCode?: string | undefined;
  readonly scope?: "platform" | "store" | undefined;
  /**
   * G7 — de qué clase es el vacío de una `not_evaluated`. Ausente en las
   * evaluadas y con una API anterior.
   */
  readonly unevaluatedReason?: UnevaluatedReason | undefined;
  /** P2 — desde cuándo lleva así (ISO). Ausente si está bien o no hay registro. */
  readonly since?: string | undefined;
}

/**
 * Las cuatro clases de vacío, en el orden en que se pintan, y la lógica que
 * reparte y explica las filas. Vivían aquí y, en otra versión, en la app de
 * Shopify; desde 2026-09-26 (§5.8) viven en `merchant-contracts` para que las
 * dos superficies no puedan volver a divergir. Se reexportan con el mismo
 * nombre para no mover a los consumidores de este módulo.
 */
export { UNEVALUATED_ORDER };

export type UnevaluatedReason = UnevaluatedReasonValue;

export interface UnevaluatedGroup {
  readonly reason: UnevaluatedReason;
  readonly probes: readonly ProbeView[];
}

/** P2 — un cambio de estado, para el bloque «qué ha cambiado». */
export interface ProbeChangeView {
  readonly probeId: string;
  readonly fromOutcome: string | null;
  readonly toOutcome: string;
  readonly changedAt: string;
  readonly detects?: string | undefined;
}

type Copy = Translations["agentReadiness"];

/**
 * Por qué una sonda no se pudo comprobar, en lenguaje del comerciante.
 *
 * La DECISIÓN (qué frase toca) es `whyNotCheckedKey`, compartida con Shopify;
 * aquí sólo se traduce la clave con el diccionario de esta SPA.
 */
export function whyNotChecked(
  c: Copy,
  p: Pick<ProbeView, "requires" | "unevaluatedReason" | "observedCode">
): string {
  return c.coherence[whyNotCheckedKey(p)];
}

/**
 * De dónde sale el veredicto de una sonda.
 *
 * El motor marca cada resultado con su procedencia (`measured`, `proxy`,
 * `declared`, `unavailable`). Un valor que no esté en el diccionario devuelve
 * cadena vacía y la fila no pinta nada, en vez de un código crudo.
 */
export function qualityLabel(c: Copy, p: Pick<ProbeView, "quality">): string {
  const labels = c.coherence.quality as Record<string, string | undefined>;
  return labels[p.quality] ?? "";
}

/** Reparto por ámbito — ver `splitByScope` en `merchant-contracts`. */
export function splitByScope(probes: readonly ProbeView[]): {
  readonly merchant: readonly ProbeView[];
  readonly platform: readonly ProbeView[];
} {
  return splitByScopeCompartido(probes);
}

/** Sondas sin comprobar por la clase de su vacío — ver `merchant-contracts`. */
export function groupByUnevaluatedReason(probes: readonly ProbeView[]): {
  readonly groups: readonly UnevaluatedGroup[];
  readonly sinCategoria: readonly ProbeView[];
} {
  return groupCompartido(probes);
}

/**
 * El bloque de «sin comprobar», partido por lo que desbloquea cada grupo.
 *
 * No se pinta vacío, y con una API anterior no aparece ningún encabezado: la
 * lista sale plana, exactamente como antes de este cambio. Ese caso no es
 * teórico —el bundle viaja compilado dentro de los plugins y el comerciante los
 * actualiza cuando quiere—, así que tiene su propio test.
 */
export function UnevaluatedGroups({
  c,
  probes,
}: {
  c: Copy;
  probes: readonly ProbeView[];
}): React.ReactElement | null {
  if (probes.length === 0) return null;

  const { groups, sinCategoria } = groupByUnevaluatedReason(probes);
  const copia = c.coherence.unevaluated;

  return (
    <div className="amcp-unevaluated-groups">
      {groups.map((g) => (
        <section key={g.reason} data-unevaluated-reason={g.reason}>
          <h4>{copia[g.reason].replace("{n}", String(g.probes.length))}</h4>
          <p>
            <small>{copia[`${g.reason}Hint`]}</small>
          </p>
          <ul>
            {g.probes.map((p) => (
              <ProbeRow key={p.probeId} c={c} p={p} />
            ))}
          </ul>
        </section>
      ))}

      {sinCategoria.length > 0 && (
        <section data-unevaluated-reason="unclassified">
          {/* El encabezado sólo cuando hay grupos con los que contrastar: si
              TODAS vienen sin categoría (API anterior), la lista tiene que
              seguir viéndose como antes, sin títulos nuevos. */}
          {groups.length > 0 && (
            <h4>
              {copia.unclassified.replace("{n}", String(sinCategoria.length))}
            </h4>
          )}
          <ul>
            {sinCategoria.map((p) => (
              <ProbeRow key={p.probeId} c={c} p={p} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/**
 * La insignia de la fila. Una sonda sin veredicto dice QUÉ la tiene parada
 * («Falta un ajuste», «Esperando datos», «No aplica», «Reintentaremos»): un
 * «sin comprobar» genérico se lee como avería de la tienda y no dice si hay
 * que hacer algo. Sólo una ejecución guardada sin categoría (API anterior)
 * cae al texto genérico.
 */
export function outcomeBadge(
  c: Copy,
  p: Pick<ProbeView, "outcome" | "unevaluatedReason">
): string {
  if (p.outcome === "not_evaluated" && p.unevaluatedReason !== undefined) {
    return c.coherence.pending[p.unevaluatedReason];
  }
  return c.coherence.outcome[p.outcome];
}

/** Una fila: qué mira, qué declaras, qué responde, y de dónde sale el veredicto. */
export function ProbeRow({
  c,
  p,
}: {
  c: Copy;
  p: ProbeView;
}): React.ReactElement {
  const hayDeclarado = p.declared !== undefined && p.declared !== "";
  const hayObservado = p.observed !== undefined && p.observed !== "";

  return (
    <li
      data-outcome={p.outcome}
      data-unevaluated-reason={
        p.outcome === "not_evaluated" ? p.unevaluatedReason : undefined
      }
    >
      <strong>{outcomeBadge(c, p)}</strong>{" "}
      {/* Qué mira la sonda, antes del veredicto: sin esto la fila obliga a
          adivinar de qué va. Si la API no lo manda, no se pinta nada. */}
      {p.detects !== undefined && p.detects !== "" ? (
        <em>{p.detects}: </em>
      ) : null}
      {/* Las dos mitades de la columna. `declared` sólo cuando existe: una API
          anterior no lo manda y no se inventa un hueco con etiqueta. */}
      {hayDeclarado && (
        <span className="amcp-probe-declared">
          {c.coherence.declaredLabel}: {p.declared}
          {hayObservado ? " · " : null}
        </span>
      )}
      {hayObservado ? (
        <span className="amcp-probe-observed">
          {hayDeclarado ? `${c.coherence.observedLabel}: ` : null}
          {p.observed}
        </span>
      ) : (
        /* Cuando una sonda revienta, el motor la marca `not_evaluated` y no
           deja texto. La fila no se queda muda. */
        c.coherence.noText
      )}
      {/* Y por qué no se pudo comprobar. Un «sin comprobar» sin motivo se lee
          como avería de la tienda. */}
      {p.outcome === "not_evaluated" ? (
        <small> {whyNotChecked(c, p)}</small>
      ) : null}
      {/* la API mandó un resultado que esta versión no sabe nombrar. La
          fila se queda, con su texto observado, y dice por qué no se clasifica
          en vez de fingir un «correcto» o un «no cuadra». */}
      {p.outcome === "unknown" ? (
        <small> {c.coherence.unknownOutcomeHint}</small>
      ) : null}
      {/* De dónde sale el veredicto, sólo en las que SÍ se evaluaron: en las no
          evaluadas la procedencia ya la dice `whyNotChecked`. */}
      {p.outcome !== "not_evaluated" && qualityLabel(c, p) ? (
        <small> · {qualityLabel(c, p)}</small>
      ) : null}
      {/* P2 — desde cuándo. «No cuadra» sin fecha no distingue lo que se rompió
          anoche de lo que lleva roto tres semanas, y eso es justo lo que decide
          a qué mirar primero. Ausente si está bien o si el registro de
          transiciones aún no tiene nada de esta tienda. */}
      {p.since !== undefined && (
        <small>
          {" · "}
          {c.coherence.since.replace(
            "{fecha}",
            new Date(p.since).toLocaleDateString()
          )}
        </small>
      )}
      {/* Un «no cuadra» del comerciante dice también qué hacer y dónde, igual
          que en la app de Shopify. Las de plataforma no: son cosa nuestra. */}
      {p.outcome === "incoherent" && p.scope !== "platform" ? (
        <RemediationHint
          c={c}
          findingId={`probe-${p.probeId}`}
          observedCode={p.observedCode}
        />
      ) : null}
    </li>
  );
}

/**
 * P2 — qué ha cambiado.
 *
 * La otra mitad del bucle. Sin esto el comerciante arregla algo y el panel no
 * se acuerda de que antes estaba mal, así que no puede decirle que lo arregló:
 * la lista de incoherencias simplemente encoge, en silencio, hasta 26 h
 * después.
 *
 * No se pinta vacío: una tienda estable no genera transiciones, y un bloque que
 * dice «no ha cambiado nada» todos los días es ruido.
 */
export function RecentChanges({
  c,
  cambios,
}: {
  c: Copy;
  cambios: readonly ProbeChangeView[];
}): React.ReactElement | null {
  if (cambios.length === 0) return null;

  return (
    <section aria-labelledby="ar-cambios">
      <h3 id="ar-cambios">{c.changes.title}</h3>
      <p>
        <small>{c.changes.hint}</small>
      </p>
      <ul>
        {cambios.map((t) => (
          <li key={`${t.probeId}-${t.changedAt}`} data-outcome={t.toOutcome}>
            <small>{new Date(t.changedAt).toLocaleDateString()}</small>{" "}
            {t.detects !== undefined && t.detects !== "" ? (
              <em>{t.detects}: </em>
            ) : null}
            {/* `fromOutcome` nulo = primera vez que se mira esta sonda, que NO
                es «venía de estar bien». Decirlo mal haría parecer que una
                tienda recién conectada acaba de romperse. */}
            {t.fromOutcome === null
              ? c.changes.firstSeen.replace(
                  "{estado}",
                  c.coherence.outcome[
                    t.toOutcome as keyof typeof c.coherence.outcome
                  ] ?? t.toOutcome
                )
              : c.changes.moved
                  .replace(
                    "{antes}",
                    c.coherence.outcome[
                      t.fromOutcome as keyof typeof c.coherence.outcome
                    ] ?? t.fromOutcome
                  )
                  .replace(
                    "{ahora}",
                    c.coherence.outcome[
                      t.toOutcome as keyof typeof c.coherence.outcome
                    ] ?? t.toOutcome
                  )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * La tira de averías nuestras.
 *
 * No se pinta si no hay ninguna: un bloque vacío que dice «no hay incidencias
 * de plataforma» es ruido en el panel de alguien que ha venido a mirar su
 * tienda. Tampoco se pinta con una API anterior, que no manda `scope` y deja
 * esta lista vacía por construcción.
 */
export function PlatformIncidents({
  c,
  probes,
  count,
}: {
  c: Copy;
  probes: readonly ProbeView[];
  /** La cifra del servidor (`platformIncidentTotal`). Ausente = no se pinta. */
  count?: number;
}): React.ReactElement | null {
  if (probes.length === 0) return null;

  return (
    <div className="amcp-platform-incidents" role="note">
      <h4>{c.coherence.platformTitle}</h4>
      {count !== undefined && count > 0 && (
        <p>
          <strong>
            {c.coherence.platformCount.replace("{n}", String(count))}
          </strong>
        </p>
      )}
      <p>
        <small>{c.coherence.platformHint}</small>
      </p>
      <ul>
        {probes.map((p) => (
          <ProbeRow key={p.probeId} c={c} p={p} />
        ))}
      </ul>
      <p>
        <a href={STATUS_URL} target="_blank" rel="noreferrer">
          {c.coherence.platformLink}
        </a>
      </p>
    </div>
  );
}
