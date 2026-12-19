import React from "react";
import type { SalesAttributionSource } from "@agenticmcpstores/merchant-contracts";
import { useT, useLocale } from "../../lib/i18n.js";
import { statusOf } from "../aprobaciones/hooks.js";
import { fill, formatMoney } from "./format.js";
import { useSalesByAgent, type SalesAttributionResponse } from "./hooks.js";
import { BTN_SECONDARY, SKELETON } from "./ui.js";

type Copy = ReturnType<typeof useT>["inicio"];

const SOURCE_LABEL: Record<SalesAttributionSource, keyof Copy> = {
  receipt: "byAgentSourceReceipt",
  verified_credential: "byAgentSourceVerified",
  store_declared: "byAgentSourceDeclared",
  unidentified: "byAgentSourceUnidentified",
  session: "byAgentSourceSession",
};

const CHANNEL_LABEL: Record<string, string> = {
  MCP: "MCP",
  UCP: "UCP",
  ACP: "ACP",
  WEBMCP: "WebMCP",
  BROWSER: "Browser",
};

const hasAgentSales = (d: SalesAttributionResponse): boolean =>
  d.byCurrency.some((c) => c.agents.orders > 0);

/**
 * Ventas por agente y por canal (M2). Sin ranking ni puntuación: las
 * filas van en el orden estable que manda el servidor y no se numeran.
 * Bandera apagada en el servidor = 404 = la tarjeta no existe.
 */
export const SalesByAgent = (): React.ReactElement | null => {
  const t = useT();
  const locale = useLocale();
  const q = useSalesByAgent();
  const c = t.inicio;

  if (q.isError && statusOf(q.error) === 404) return null;

  const shell = (body: React.ReactNode): React.ReactElement => (
    <section
      aria-labelledby="inicio-by-agent"
      data-testid="sales-by-agent"
      className="space-y-3 rounded-lg border border-gray-300 bg-white p-4"
    >
      <h2
        id="inicio-by-agent"
        className="text-base font-semibold text-gray-900"
      >
        {c.byAgentTitle}
      </h2>
      {body}
    </section>
  );

  if (q.data === undefined && !q.isError) {
    return shell(
      <div role="status" aria-label={c.byAgentLoading} className="space-y-2">
        <div className={`h-6 w-48 ${SKELETON}`} />
        <div className={`h-4 w-64 ${SKELETON}`} />
      </div>
    );
  }

  if (q.data === undefined || !q.data.measured) {
    const truncated = q.data?.truncated === true;
    return shell(
      <div role="alert" className="space-y-2">
        <p className="text-sm text-gray-800">
          {truncated ? c.byAgentTruncated : c.byAgentError}
        </p>
        <button
          type="button"
          onClick={() => void q.refetch()}
          className={BTN_SECONDARY}
        >
          {c.byAgentRetry}
        </button>
      </div>
    );
  }

  const d = q.data;
  if (!hasAgentSales(d)) {
    return shell(
      <>
        <p className="text-sm text-gray-800">{c.byAgentEmpty}</p>
        <p className="text-xs text-gray-600">{c.byAgentDefinition}</p>
      </>
    );
  }

  return shell(
    <>
      <p className="text-sm text-gray-700">{c.byAgentIntro}</p>
      {d.byCurrency.map((cur) => (
        <div key={cur.currency} className="space-y-2">
          <p className="text-sm font-semibold text-gray-900">
            {fill(c.byAgentOfTotal, {
              agentAmount: formatMoney(cur.agents.amount, cur.currency, locale),
              totalAmount: formatMoney(cur.total.amount, cur.currency, locale),
              agentOrders: cur.agents.orders,
              totalOrders: cur.total.orders,
            })}
          </p>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{c.byAgentTitle}</caption>
            <thead>
              <tr className="text-gray-700">
                <th scope="col">{c.byAgentColAgent}</th>
                <th scope="col">{c.byAgentColSource}</th>
                <th scope="col">{c.byAgentColOrders}</th>
                <th scope="col">{c.byAgentColAmount}</th>
                <th scope="col">{c.byAgentColRefunded}</th>
              </tr>
            </thead>
            <tbody>
              {cur.byAgent.map((a) => (
                <tr key={a.agentRef}>
                  <td>
                    {a.displayName ?? c.byAgentUnnamed}
                    {a.attributionSource !== "session" &&
                      ` #${a.agentRef.slice(0, 4)}`}
                  </td>
                  <td>{String(c[SOURCE_LABEL[a.attributionSource]])}</td>
                  <td>{a.orders}</td>
                  <td>{formatMoney(a.amount, cur.currency, locale)}</td>
                  <td>{a.refundedOrders}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-sm font-semibold text-gray-900">
            {c.byAgentChannels}
          </p>
          <ul className="text-sm text-gray-800">
            {cur.byChannel.map((ch) => (
              <li key={ch.channel}>
                {ch.channel === "unregistered"
                  ? c.byAgentChannelUnregistered
                  : (CHANNEL_LABEL[ch.channel] ?? ch.channel)}
                : {ch.orders} · {formatMoney(ch.amount, cur.currency, locale)}
              </li>
            ))}
          </ul>
          {cur.unattributedAgentOrders > 0 && (
            <p className="text-xs text-gray-600">
              {fill(c.byAgentUnattributed, {
                count: cur.unattributedAgentOrders,
              })}
            </p>
          )}
        </div>
      ))}
      {d.excluded.unknownTotals > 0 && (
        <p className="text-xs text-gray-600">
          {fill(c.byAgentUnknownAmounts, { count: d.excluded.unknownTotals })}
        </p>
      )}
      <p className="text-xs text-gray-600">{c.byAgentDefinition}</p>
    </>
  );
};
