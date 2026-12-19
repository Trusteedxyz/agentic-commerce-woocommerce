import React from "react";
import { useT, useLocale } from "../../lib/i18n.js";
import { navigate } from "../../lib/navigate.js";
import {
  isAgentPending,
  isAgentSale,
} from "@agenticmcpstores/merchant-contracts";
import { channelCell } from "../../lib/orderCells.js";
import { fill, formatUtc } from "./format.js";
import { StatusIcon } from "./StatusIcon.js";
import { BTN_SECONDARY, LINK, SKELETON } from "./ui.js";
import { deriveView } from "./queryState.js";
import { useAgentOrders } from "./hooks.js";

const ROWS = 5;

const shortAgent = (id: string): string =>
  id.length > 14 ? `${id.slice(0, 12)}…` : id;

/** Últimas 5 ventas a agentes, del mismo listado que el KPI de ventas. */
export const RecentSales = (): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const q = useAgentOrders();
  const view = deriveView(q);
  const items = q.data?.items ?? [];
  // Misma definición que el resumen del servidor (isAgentSale): un pedido sin
  // cobrar es un intento sin completar, no una venta.
  const attempts = items.filter(isAgentPending).length;
  const rows = [...items]
    .filter(isAgentSale)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, ROWS);
  const empty =
    view.state === "ready" &&
    rows.length === 0 &&
    q.data !== undefined &&
    q.data.nextCursor === null;

  return (
    <section
      aria-labelledby="inicio-recent"
      className="rounded-lg border border-gray-300 bg-white p-4"
      data-testid="recent-sales"
      data-state={empty ? "empty" : view.state}
    >
      <h2
        id="inicio-recent"
        className="mb-3 text-base font-semibold text-gray-900"
      >
        {t.inicio.recentTitle}
      </h2>
      {view.state === "loading" && (
        <div
          role="status"
          aria-label={fill(t.inicio.kpiLoading, { name: t.inicio.recentTitle })}
          className="space-y-2"
        >
          {[0, 1, 2].map((i) => (
            <div key={i} className={`h-6 w-full ${SKELETON}`} />
          ))}
        </div>
      )}
      {view.state === "error" && (
        <div role="alert" className="space-y-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-red-700">
            <StatusIcon kind="error" />
            {t.inicio.kpiErrorTitle}
          </p>
          <button
            type="button"
            onClick={() => void q.refetch()}
            className={BTN_SECONDARY}
          >
            {t.inicio.kpiRetry}
          </button>
        </div>
      )}
      {view.state === "forbidden" && (
        <p
          role="status"
          className="flex items-center gap-1.5 text-sm font-semibold text-gray-800"
        >
          <StatusIcon kind="lock" />
          {t.inicio.kpiForbiddenTitle}. {t.inicio.kpiForbiddenBody}
        </p>
      )}
      {view.state === "ready" && view.delayed && (
        <p className="mb-2 text-xs text-amber-800" role="status">
          {fill(t.inicio.kpiDelayed, {
            date: formatUtc(new Date(q.dataUpdatedAt).toISOString(), locale),
          })}
        </p>
      )}
      {empty && (
        <div className="space-y-1">
          <p className="text-sm font-semibold text-gray-900">
            {t.inicio.recentEmpty}
          </p>
          <p className="text-sm text-gray-700">{t.inicio.recentEmptyDesc}</p>
        </div>
      )}
      {view.state === "ready" && rows.length > 0 && (
        <div className="overflow-x-auto">
          <table
            className="min-w-full text-sm"
            aria-label={t.inicio.recentTableLabel}
          >
            <thead>
              <tr className="border-b border-gray-300 text-left text-xs font-semibold uppercase tracking-wide text-gray-700">
                <th scope="col" className="px-3 py-2">
                  {t.inicio.recentColDate}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t.inicio.recentColType}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t.inicio.recentColAgent}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t.inicio.recentColReceipt}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {rows.map((o) => (
                <tr key={o.id}>
                  <td className="px-3 py-2 text-gray-800">
                    {formatUtc(o.createdAt, locale)}
                  </td>
                  <td className="px-3 py-2 text-gray-800">
                    {channelCell(t.misVentas, o)}
                  </td>
                  <td
                    className="px-3 py-2 font-mono text-xs text-gray-800"
                    title={o.agentId ?? undefined}
                  >
                    {o.agentId
                      ? shortAgent(o.agentId)
                      : t.inicio.recentAgentUnnamed}
                  </td>
                  <td className="px-3 py-2">
                    {o.receiptId ? (
                      <button
                        type="button"
                        onClick={() =>
                          navigate("mis-ventas", `#ventas-ia/${o.receiptId}`)
                        }
                        className={LINK}
                      >
                        {t.inicio.recentReceipt}
                      </button>
                    ) : (
                      <span className="text-gray-700">
                        {t.inicio.recentNoReceipt}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {view.state === "ready" && attempts > 0 && (
        <p className="mt-3 text-sm text-gray-700" data-testid="recent-attempts">
          {fill(
            attempts === 1
              ? t.inicio.recentAttemptsOne
              : t.inicio.recentAttemptsMany,
            { count: attempts }
          )}
        </p>
      )}
      <div className="mt-3">
        <button
          type="button"
          onClick={() => navigate("mis-ventas")}
          className={BTN_SECONDARY}
        >
          {t.inicio.recentViewAll}
        </button>
      </div>
    </section>
  );
};
