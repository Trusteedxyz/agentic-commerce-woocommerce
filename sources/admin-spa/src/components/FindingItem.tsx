/**
 * Un hallazgo: qué pasa, qué hacer y quién lo lleva.
 *
 * Extraído de `pages/AgentReadiness.tsx`, que pasaba del límite de tamaño del
 * repositorio. Aquí vive también P7 — la gravedad, que viajaba en el contrato
 * desde el primer día y no se pintaba en ninguna superficie de este panel: dos
 * hallazgos con el mismo impacto medido se leían idénticos siendo uno crítico
 * y el otro menor.
 *
 * **Nada de esto reordena.** El orden lo decide `compareFindings` en el
 * servidor y ordenar aquí publicaría un segundo criterio; la gravedad se
 * enseña, no se usa para colocar.
 */

import React from "react";

import {
  remediationFor,
  probeIdFromFindingId,
  navigateSection,
  externalDashboardUrl,
} from "../lib/remediation.js";
import type { FindingsEmptyState } from "@agenticmcpstores/merchant-contracts";
import type { Translations } from "../lib/i18n.js";
import {
  SuggestedRuleCard,
  type SuggestedRuleView,
} from "./readiness/SuggestedRuleCard.js";

type Copy = Translations["agentReadiness"];

export interface FindingView {
  readonly id: string;
  readonly title: string;
  /** `unknown` = la API mandó una gravedad que esta versión no conoce. */
  readonly severity: "critical" | "high" | "medium" | "low" | "unknown";
  readonly observedImpact: {
    readonly agentsAffected?: number | undefined;
    readonly failedCalls?: number | undefined;
  } | null;
  readonly prescription: {
    readonly what: string;
    readonly how: string;
    readonly effort: "low" | "medium" | "high" | "unknown";
    readonly risk: "low" | "medium" | "high" | "unknown";
    readonly owner:
      | "business"
      | "marketing"
      | "frontend"
      | "backend"
      | "security"
      | "unknown";
    /** Ausente salvo `READINESS_RULE_SUGGESTIONS_ENABLED` y regla ausente/OFF. */
    readonly suggestedRule?: SuggestedRuleView;
    /** La sugerencia no se pudo comprobar (avería de lectura), no ausencia. */
    readonly suggestionUnreadable?: boolean;
  };
}

/**
 * Qué hacer y, cuando existe, dónde — para UN hallazgo derivado de una sonda
 * de coherencia. Los derivados de tráfico observado (`id: "tool-<nombre>"`) no
 * tienen sonda asociada: `remediationFor` devuelve `null` y no se pinta nada,
 * en vez de un enlace inventado.
 */
export function RemediationHint({
  c,
  findingId,
  observedCode,
}: {
  c: Copy;
  findingId: string;
  observedCode?: string | undefined;
}): React.ReactElement | null {
  const rem = remediationFor(c, probeIdFromFindingId(findingId), observedCode);
  if (!rem) return null;
  const link = rem.link;
  return (
    <p className="amcp-remediation">
      {rem.text}
      {link?.type === "internal" && (
        <>
          {" "}
          <button
            type="button"
            className="amcp-link-button"
            onClick={() => navigateSection(link.section)}
          >
            {rem.ctaLabel}
          </button>
        </>
      )}
      {link?.type === "external" && (
        <>
          {" "}
          <a
            href={externalDashboardUrl(link.path)}
            target="_blank"
            rel="noreferrer"
          >
            {rem.ctaLabel}
          </a>
        </>
      )}
    </p>
  );
}

export function FindingItem({
  c,
  f,
}: {
  c: Copy;
  f: FindingView;
}): React.ReactElement {
  return (
    <li data-severity={f.severity}>
      <h4>{f.title}</h4>

      <p>
        <small>
          {c.findings.severity}: {c.findings.severities[f.severity]}
        </small>
      </p>

      {/* El impacto sólo se pinta cuando está MEDIDO. Sin él no se inventa un
          cero, se omite el bloque. */}
      {f.observedImpact !== null && (
        <p>
          {f.observedImpact.failedCalls !== undefined &&
            c.findings.failedCalls.replace(
              "{n}",
              String(f.observedImpact.failedCalls)
            )}
          {f.observedImpact.agentsAffected !== undefined && (
            <>
              {" · "}
              {c.findings.agentsAffected.replace(
                "{n}",
                String(f.observedImpact.agentsAffected)
              )}
            </>
          )}
        </p>
      )}

      <p>
        <strong>{c.findings.whatTitle}: </strong>
        {f.prescription.what}
      </p>
      <p>
        <strong>{c.findings.howTitle}: </strong>
        {f.prescription.how}
      </p>
      <RemediationHint c={c} findingId={f.id} />
      <SuggestedRuleCard
        c={c.findings.suggestion}
        suggestion={f.prescription.suggestedRule}
        unreadable={f.prescription.suggestionUnreadable}
      />
      <p>
        <small>
          {c.findings.owner}: {c.findings.owners[f.prescription.owner]} ·{" "}
          {c.findings.effort}: {c.findings.levels[f.prescription.effort]} ·{" "}
          {c.findings.risk}: {c.findings.levels[f.prescription.risk]}
        </small>
      </p>
    </li>
  );
}

/**
 * U6 — la lista vacía no es un aprobado cuando no se ha mirado nada o sólo una
 * parte. Qué caso es lo decide `findingsEmptyState` (`merchant-contracts`),
 * compartido con la app de Shopify; aquí sólo se elige la frase.
 */
export function FindingsEmpty({
  c,
  estado,
}: {
  c: Copy;
  estado: Exclude<FindingsEmptyState, { kind: "has_findings" }>;
}): React.ReactElement {
  const f = c.findings;
  switch (estado.kind) {
    case "never_checked":
      return (
        <div data-empty-kind={estado.kind}>
          <p>{f.neverChecked}</p>
          <small>{f.neverCheckedHint}</small>
        </div>
      );
    case "nothing_evaluated":
      return (
        <div data-empty-kind={estado.kind}>
          <p>{f.nothingEvaluated.replace("{total}", String(estado.total))}</p>
          <small>{f.nothingEvaluatedHint}</small>
        </div>
      );
    case "clean_partial":
      return (
        <div data-empty-kind={estado.kind}>
          <p>
            {f.partial
              .replace("{evaluated}", String(estado.evaluated))
              .replace("{total}", String(estado.total))}
          </p>
          <small>{f.partialHint}</small>
        </div>
      );
    case "clean":
      return (
        <div data-empty-kind={estado.kind}>
          <p>{f.none}</p>
          <small>{f.noneHint}</small>
        </div>
      );
  }
}
