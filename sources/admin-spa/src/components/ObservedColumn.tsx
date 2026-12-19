/**
 * Columna 3 — lo que hemos visto pasar por nuestro endpoint.
 *
 * Extraída de `pages/AgentReadiness.tsx`, que pasaba del límite de tamaño del
 * repositorio. Aquí viven dos frases que eran falsas:
 *
 *  - U4: con la lectura FALLIDA el panel decía «no hemos observado ningún
 *    agente», que es justo la mentira que `unavailableReason` existe para
 *    evitar. La clase de vacío la decide `observedEmptyKind`.
 *  - B11: el % de éxito contaba los bloqueos previstos como fallo. La tasa la
 *    calcula `toolSuccessView` sobre lo que SÍ podía salir bien, y el número
 *    de bloqueos se dice al lado.
 *
 * Las dos funciones viven en `merchant-contracts`, compartidas con Shopify.
 */

import React from "react";
import {
  observedEmptyKind,
  webMcpChannelApplies,
  toolSuccessView,
  type ObservedEmptyKind,
} from "@agenticmcpstores/merchant-contracts";

import type { Translations } from "../lib/i18n.js";

type Copy = Translations["agentReadiness"];

export interface ObservedView {
  readonly quality: string;
  readonly unavailableReason?: string | undefined;
  readonly deployment?: string | undefined;
  readonly agentIdentifiers?: number | undefined;
  readonly verifiedAgents?: number | undefined;
  readonly agents: readonly {
    readonly agentId: string;
    readonly provider?: string | undefined;
    readonly verificationStatus?: string | undefined;
    readonly calls: number;
  }[];
  readonly toolOutcomes: readonly {
    readonly tool: string;
    readonly calls: number;
    readonly successRate: number;
    readonly deniedCalls?: number | undefined;
    readonly p95Ms?: number | undefined;
    readonly avgEstimatedTokens?: number | undefined;
    readonly errorBreakdown?:
      | readonly { readonly code: string; readonly count: number }[]
      | undefined;
    readonly zeroResultCalls?: number | undefined;
  }[];
  readonly callsByStage?:
    | readonly {
        readonly stage: string;
        readonly tool: string;
        readonly calls: number;
        readonly failed: number;
      }[]
    | undefined;
}

function textoDelVacio(
  c: Copy,
  kind: ObservedEmptyKind
): { readonly titulo: string; readonly pista: string } {
  const o = c.observed;
  switch (kind) {
    case "read_failed":
      return { titulo: o.readFailed, pista: o.readFailedHint };
    case "unknown":
      return { titulo: o.unknownEmpty, pista: o.unknownEmptyHint };
    case "no_traffic":
      return { titulo: o.noTraffic, pista: o.noTrafficHint };
  }
}

function Embudo({
  c,
  etapas,
}: {
  c: Copy;
  etapas: NonNullable<ObservedView["callsByStage"]>;
}): React.ReactElement {
  const nombres = c.observed.stages as Record<string, string | undefined>;
  return (
    <div className="amcp-funnel">
      <h4>{c.observed.funnelTitle}</h4>
      {/* Sin identidad no se puede atribuir un recorrido a nadie. */}
      <p>
        <small>{c.observed.funnelCallsNotVisitors}</small>
      </p>
      <ul>
        {etapas.map((etapa, i) => (
          <li key={`${etapa.stage}-${i}`}>
            {nombres[etapa.stage] ?? c.observed.stages.unknown} · {etapa.tool} ·{" "}
            {c.observed.stageCalls.replace("{n}", String(etapa.calls))}
            {etapa.failed > 0
              ? ` · ${c.observed.stageFailed.replace("{n}", String(etapa.failed))}`
              : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}

function CeldaExito({
  c,
  tool,
}: {
  c: Copy;
  tool: ObservedView["toolOutcomes"][number];
}): React.ReactElement {
  const v = toolSuccessView(tool);
  const denegadas = v.deniedCalls ?? 0;
  return (
    <td data-tone={v.tone}>
      {v.pct === null ? c.observed.allDenied : `${v.pct}%`}
      {denegadas > 0 && (
        <>
          <br />
          <small>
            {c.observed.deniedCalls.replace("{n}", String(denegadas))}
          </small>
        </>
      )}
    </td>
  );
}

/**
 * Qué columnas opcionales tienen al menos un dato medido.
 *
 * Una columna en la que TODAS las filas dicen «No medido» no informa de nada y
 * se come el ancho de las que sí: se omite entera. Basta con UNA fila medida
 * para que la columna aparezca, y entonces las demás filas siguen diciendo «No
 * medido» —ahí la diferencia sí es información—. Un 0 cuenta como medido.
 */
export function measuredColumns(tools: ObservedView["toolOutcomes"]): {
  cost: boolean;
  failureReasons: boolean;
  zeroResults: boolean;
} {
  return {
    cost: tools.some((t) => t.avgEstimatedTokens !== undefined),
    failureReasons: tools.some((t) => t.errorBreakdown !== undefined),
    zeroResults: tools.some((t) => t.zeroResultCalls !== undefined),
  };
}

function TablaDeAcciones({
  c,
  tools,
}: {
  c: Copy;
  tools: ObservedView["toolOutcomes"];
}): React.ReactElement {
  const cols = measuredColumns(tools);
  return (
    <div className="amcp-table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">{c.observed.tool}</th>
            <th scope="col">{c.observed.calls}</th>
            <th scope="col">{c.observed.success}</th>
            <th scope="col">{c.observed.p95}</th>
            {cols.cost && <th scope="col">{c.observed.cost}</th>}
            {cols.failureReasons && (
              <th scope="col">{c.observed.failureReasons}</th>
            )}
            {cols.zeroResults && <th scope="col">{c.observed.zeroResults}</th>}
          </tr>
        </thead>
        <tbody>
          {tools.map((tool) => (
            <tr key={tool.tool}>
              <td>{tool.tool}</td>
              <td>{tool.calls}</td>
              <CeldaExito c={c} tool={tool} />
              <td>{tool.p95Ms !== undefined ? `${tool.p95Ms} ms` : "—"}</td>
              {/* El coste se omite en origen cuando no se midió: «no medido»,
                  no un 0 que diría «gratis». */}
              {cols.cost && (
                <td>
                  {tool.avgEstimatedTokens !== undefined
                    ? c.observed.tokensApprox.replace(
                        "{n}",
                        String(tool.avgEstimatedTokens)
                      )
                    : c.observed.notMeasured}
                </td>
              )}
              {/* El código se enseña LITERAL, como la columna de terceros. */}
              {cols.failureReasons && (
                <td>
                  {tool.errorBreakdown === undefined
                    ? c.observed.notMeasured
                    : tool.errorBreakdown.length === 0
                      ? "—"
                      : tool.errorBreakdown
                          .map((e) => `${e.code} (${e.count})`)
                          .join(" · ")}
                </td>
              )}
              {/* Un 0 aquí SÍ es medición; la ausencia es «no medido». */}
              {cols.zeroResults && (
                <td>
                  {tool.zeroResultCalls === undefined
                    ? c.observed.notMeasured
                    : tool.zeroResultCalls}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ObservedColumn({
  c,
  observed,
  loading,
  platform,
}: {
  c: Copy;
  observed: ObservedView | undefined;
  loading: boolean;
  platform?: string | undefined;
}): React.ReactElement {
  const vacio = observed ? observedEmptyKind(observed) : null;

  return (
    <article aria-labelledby="ar-observado">
      <h3 id="ar-observado">{c.observed.title}</h3>

      {/* G18 — huella del despliegue que sirvió el dato. */}
      {observed?.deployment && (
        <small>
          {c.observed.deploymentHint.replace("{id}", observed.deployment)}
        </small>
      )}

      {loading && <p>{c.loading}</p>}

      {vacio !== null && (
        <div data-empty-kind={vacio}>
          {/* NO se pinta un 0: un cero se leería como medición. */}
          <p>{textoDelVacio(c, vacio).titulo}</p>
          <small>{textoDelVacio(c, vacio).pista}</small>
        </div>
      )}

      {observed && vacio === null && (
        <>
          <h4>{c.observed.agentsTitle}</h4>
          {observed.agentIdentifiers !== undefined && (
            <p data-agent-counts>
              {observed.agentIdentifiers === 1
                ? c.observed.identifiersOne
                : c.observed.identifiersMany.replace(
                    "{n}",
                    String(observed.agentIdentifiers)
                  )}
              {observed.verifiedAgents !== undefined &&
                ` · ${
                  observed.verifiedAgents === 1
                    ? c.observed.verifiedOne
                    : c.observed.verifiedMany.replace(
                        "{n}",
                        String(observed.verifiedAgents)
                      )
                }`}
            </p>
          )}
          {observed.agents.length === 0 ? (
            <p>{c.observed.noAgents}</p>
          ) : (
            <div className="amcp-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{c.observed.agent}</th>
                    <th scope="col">{c.observed.provider}</th>
                    <th scope="col">{c.observed.calls}</th>
                  </tr>
                </thead>
                <tbody>
                  {observed.agents.map((a) => (
                    <tr key={a.agentId}>
                      <td>
                        {a.agentId}
                        {/* Un agente que dice ser quien es no está verificado:
                          se marca, igual que en la app de Shopify. */}
                        {a.verificationStatus !== undefined &&
                          a.verificationStatus !== "verified" && (
                            <small> · {c.observed.unverified}</small>
                          )}
                      </td>
                      <td>{a.provider ?? c.observed.unknown}</td>
                      <td>{a.calls}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h4>{c.observed.toolsTitle}</h4>
          {observed.callsByStage && (
            <Embudo c={c} etapas={observed.callsByStage} />
          )}

          <TablaDeAcciones c={c} tools={observed.toolOutcomes} />
        </>
      )}

      {/* T100h/T100i — el canal B no es este tráfico: corre en el navegador
          del visitante, y sin bridge (Odoo, Wix) no existe: «no aplica». */}
      {/* Sin plataforma (carga o error) no se sabe si hay bridge: no se pinta. */}
      {platform !== undefined && (
        <p
          data-webmcp-channel={
            webMcpChannelApplies(platform) ? "browser" : "not_applicable"
          }
        >
          <small>
            {webMcpChannelApplies(platform)
              ? c.observed.webMcpBrowser
              : c.observed.webMcpNotApplicable}
          </small>
        </p>
      )}
    </article>
  );
}
