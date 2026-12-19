import React from "react";
import { useT, useLocale } from "../../lib/i18n.js";
import { navigate } from "../../lib/navigate.js";
import { fill, formatUtc } from "./format.js";
import { KpiCard, KpiDetail, KpiValue, type KpiState } from "./KpiCard.js";
import { deriveView } from "./queryState.js";
import { useRuleStats, type RuleStats } from "./hooks.js";

type Row = RuleStats["rules"][number];

const sum = (
  rows: readonly Row[],
  pick: (r: Row) => number | undefined
): number => rows.reduce((acc, r) => acc + (pick(r) ?? 0), 0);

export const summarizeRules = (
  rules: readonly Row[]
): {
  readonly blocked: number;
  readonly pending: number;
  readonly failOpen: number;
  readonly activity: number;
} => {
  const blocked = sum(rules, (r) => r.blockedCount);
  const pending = sum(rules, (r) => r.pendingConfirmationCount);
  const failOpen = sum(rules, (r) => r.failOpenCount);
  const activity =
    blocked +
    pending +
    failOpen +
    sum(rules, (r) => r.observedCount) +
    sum(rules, (r) => r.allowedCount);
  return { blocked, pending, failOpen, activity };
};

/**
 * ¿Mis reglas frenan compras? Sin filas, o con todo a cero, NO se afirma
 * «0 bloqueos», se dice «sin actividad». Una avería (503 o `measured:false`)
 * NO es «sin actividad»: es el estado de error («no medido»).
 */
export const RuleBlocksKpi = (): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const q = useRuleStats();
  const view = deriveView(q);
  const s = summarizeRules(q.data?.rules ?? []);
  const unmeasured = q.data?.measured === false;
  const empty = !unmeasured && view.state === "ready" && s.activity === 0;
  const state: KpiState = unmeasured ? "error" : empty ? "empty" : view.state;
  const estimated = q.data?.estimated === true;

  return (
    <KpiCard
      testId="rule-blocks"
      name={t.inicio.rulesName}
      question={t.inicio.rulesQuestion}
      period={t.inicio.rulesPeriod}
      state={state}
      delayedNote={
        view.delayed
          ? fill(t.inicio.kpiDelayed, {
              date: formatUtc(new Date(q.dataUpdatedAt).toISOString(), locale),
            })
          : null
      }
      onRetry={() => void q.refetch()}
      linkLabel={t.inicio.rulesLink}
      onLink={() => navigate("mis-reglas")}
    >
      {empty ? (
        <>
          <KpiValue>{t.inicio.rulesEmpty}</KpiValue>
          <KpiDetail>{t.inicio.rulesEmptyDetail}</KpiDetail>
        </>
      ) : (
        <>
          <KpiValue>
            {s.blocked === 1
              ? t.inicio.rulesBlocksOne
              : fill(t.inicio.rulesBlocksMany, { count: s.blocked })}
          </KpiValue>
          {estimated && <KpiDetail>{t.inicio.rulesEstimated}</KpiDetail>}
          {s.pending > 0 && (
            <KpiDetail>
              {s.pending === 1
                ? t.inicio.rulesPendingOne
                : fill(t.inicio.rulesPendingMany, { count: s.pending })}
            </KpiDetail>
          )}
          {s.failOpen > 0 && (
            <KpiDetail>
              {s.failOpen === 1
                ? t.inicio.rulesFailOpenOne
                : fill(t.inicio.rulesFailOpenMany, { count: s.failOpen })}
            </KpiDetail>
          )}
        </>
      )}
    </KpiCard>
  );
};
