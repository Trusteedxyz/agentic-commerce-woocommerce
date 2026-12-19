import React from "react";
import { useT, useLocale, type Translations } from "../../lib/i18n.js";
import { navigate } from "../../lib/navigate.js";
import { fill, formatUtc } from "./format.js";
import { KpiCard, KpiDetail, KpiValue, type KpiState } from "./KpiCard.js";
import { deriveView } from "./queryState.js";
import { useOverview, type TrustOverview } from "./hooks.js";

type Score = TrustOverview["score"];

const levelLabel = (level: string, t: Translations["inicio"]): string => {
  switch (level) {
    case "cold_start":
      return t.trustLevelColdStart;
    case "human_established":
      return t.trustLevelHumanEstablished;
    case "agent_verified_thin":
      return t.trustLevelAgentThin;
    case "agent_verified":
      return t.trustLevelAgentVerified;
    default:
      return t.trustLevelInsufficient;
  }
};

/**
 * `ready` no implica que haya cifra: el motor emite «datos insuficientes»
 * como `ready` con `score: null`. Esa rama NUNCA se pinta como 0.
 */
const scoreOf = (score: Score): number | null =>
  score.status === "pending" ? null : score.score;

/** ¿Se fían de mi tienda los agentes? Siempre con nivel de confianza y evidencia. */
export const TrustScoreKpi = (): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const q = useOverview();
  const view = deriveView(q);
  const score = q.data?.score;
  const value = score !== undefined ? scoreOf(score) : null;
  const measured = score !== undefined && score.status !== "pending";

  const state: KpiState =
    view.state === "ready" && score !== undefined ? "ready" : view.state;

  let statusLabel: string | undefined;
  if (score?.status === "pending") statusLabel = t.inicio.trustComputing;
  else if (measured && value === null) statusLabel = t.inicio.trustInsufficient;
  else if (score?.status === "stale") statusLabel = t.inicio.trustStale;

  return (
    <KpiCard
      testId="trust-score"
      name={t.inicio.trustName}
      question={t.inicio.trustQuestion}
      state={state}
      tone={
        score?.status === "stale" || value === null ? "attention" : "neutral"
      }
      {...(statusLabel !== undefined ? { statusLabel } : {})}
      delayedNote={
        view.delayed
          ? fill(t.inicio.kpiDelayed, {
              date: formatUtc(new Date(q.dataUpdatedAt).toISOString(), locale),
            })
          : null
      }
      onRetry={() => void q.refetch()}
      linkLabel={t.inicio.trustLink}
      onLink={() => navigate("trust-center")}
    >
      {score?.status === "pending" && (
        <KpiDetail>{t.inicio.trustComputingDetail}</KpiDetail>
      )}
      {measured && value === null && (
        <KpiDetail>{t.inicio.trustInsufficientDetail}</KpiDetail>
      )}
      {measured && value !== null && score !== undefined && (
        <>
          <KpiValue>
            {fill(t.inicio.trustScoreValue, { score: value })}
          </KpiValue>
          <KpiDetail>{levelLabel(score.confidenceLevel, t.inicio)}</KpiDetail>
          <KpiDetail>
            {fill(t.inicio.trustEvidence, {
              agent: score.evidenceProfile.agentOrders,
              human: score.evidenceProfile.humanOrders,
              days: score.evidenceProfile.storeAgeDays,
            })}
          </KpiDetail>
          {score.scoreCap !== null && (
            <KpiDetail>
              {fill(t.inicio.trustCap, { cap: score.scoreCap })}
            </KpiDetail>
          )}
          {score.nextMilestone !== null && (
            <KpiDetail>
              {(t.trustReceipts.milestoneText as Record<string, string>)[
                score.nextMilestone.replace(/^milestone\./, "")
              ] ?? score.nextMilestone}
            </KpiDetail>
          )}
          <p className="text-xs text-gray-600">
            {fill(t.inicio.trustComputedAt, {
              date: formatUtc(score.computedAt, locale),
            })}
          </p>
        </>
      )}
    </KpiCard>
  );
};
