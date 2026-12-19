import React from "react";
import { useT, useLocale } from "../../lib/i18n.js";
import { navigate } from "../../lib/navigate.js";
import { fill, formatMoney, formatUtc } from "./format.js";
import { KpiCard, KpiDetail, KpiValue, type KpiState } from "./KpiCard.js";
import { deriveView } from "./queryState.js";
import { useSalesSummary } from "./hooks.js";

/**
 * ¿Cuánto me están comprando? Ventas por agentes de los últimos 30 días frente
 * al total de la tienda.
 *
 * El dato lo calcula el servidor (`sales-summary`), completo y por moneda:
 * nunca se suman monedas distintas. Si el servidor avisa de que leyó hasta el
 * tope (`truncated`), se dice que el resumen es parcial y no se afirma «sin
 * ventas». Los pedidos sin importe medible se cuentan aparte, no se ocultan.
 */
export const AgentSalesKpi = (): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const q = useSalesSummary();
  const view = deriveView(q);
  const summary = q.data;
  const rows = summary?.byCurrency ?? [];
  const agentCount = rows.reduce((acc, r) => acc + r.agentOrders, 0);
  const excluded = summary?.excludedUnknownTotals ?? 0;
  const truncated = summary?.truncated ?? false;
  const pending = summary?.agentPending?.orders ?? 0;
  const pendingLine =
    pending > 0 ? (
      <KpiDetail>
        {pending === 1
          ? t.inicio.salesPendingOne
          : fill(t.inicio.salesPendingMany, { count: pending })}
      </KpiDetail>
    ) : null;
  const empty =
    view.state === "ready" &&
    summary !== undefined &&
    agentCount === 0 &&
    !truncated &&
    excluded === 0;
  const state: KpiState = empty ? "empty" : view.state;

  return (
    <KpiCard
      testId="agent-sales"
      name={t.inicio.salesName}
      question={t.inicio.salesQuestion}
      period={t.inicio.salesPeriod}
      state={state}
      delayedNote={
        view.delayed
          ? fill(t.inicio.kpiDelayed, {
              date: formatUtc(new Date(q.dataUpdatedAt).toISOString(), locale),
            })
          : null
      }
      onRetry={() => void q.refetch()}
      linkLabel={t.inicio.salesLink}
      onLink={() => navigate("mis-ventas")}
    >
      {empty && (
        <>
          <KpiValue>{t.inicio.salesEmpty}</KpiValue>
          <KpiDetail>{t.inicio.salesEmptyDetail}</KpiDetail>
          {pendingLine}
        </>
      )}
      {!empty && view.state === "ready" && summary !== undefined && (
        <>
          <KpiValue>
            {agentCount === 0
              ? t.inicio.salesIncomplete
              : agentCount === 1
                ? t.inicio.salesOrdersOne
                : fill(t.inicio.salesOrdersMany, { count: agentCount })}
          </KpiValue>
          {rows.map((r) => (
            <KpiDetail key={r.currency}>
              {fill(
                r.totalOrders === 1
                  ? t.inicio.salesCompareLineOne
                  : t.inicio.salesCompareLine,
                {
                  agentAmount: formatMoney(r.agentAmount, r.currency, locale),
                  totalAmount: formatMoney(r.totalAmount, r.currency, locale),
                  agentOrders: r.agentOrders,
                  totalOrders: r.totalOrders,
                  days: summary.periodDays,
                }
              )}
            </KpiDetail>
          ))}
          {excluded > 0 && (
            <KpiDetail>
              {excluded === 1
                ? t.inicio.salesExcludedOne
                : fill(t.inicio.salesExcludedMany, { count: excluded })}
            </KpiDetail>
          )}
          {pendingLine}
          {truncated && <KpiDetail>{t.inicio.salesTruncated}</KpiDetail>}
        </>
      )}
    </KpiCard>
  );
};
