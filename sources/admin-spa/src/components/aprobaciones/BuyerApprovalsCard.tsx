/**
 * «Compras pendientes de tu cliente»: recuento de compras que el comprador no
 * llegó a confirmar. 404 (`buyer_approval_stats_disabled`) = bandera apagada:
 * no se pinta nada. «No medido» nunca se pinta como 0.
 */
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { useLocale, useT } from "../../lib/i18n.js";
import { fill } from "../inicio/format.js";
import { statusOf } from "./hooks.js";

const AgentRow = z.object({
  agentClient: z.string().nullable(),
  requested: z.number(),
  confirmed: z.number(),
  notConfirmed: z.number(),
  rejected: z.number(),
});
const Schema = z.union([
  z.object({
    measured: z.literal(false),
    reason: z.enum([
      "demo_store",
      "not_recording",
      "not_applicable",
      "unavailable",
    ]),
  }),
  z.object({
    measured: z.literal(true),
    requested: z.number(),
    confirmed: z.number(),
    notConfirmed: z.number(),
    rejected: z.number(),
    minSample: z.number(),
    confirmationRate: z.number().nullable(),
    notConfirmedValue: z.array(
      z.object({ currency: z.string(), amountMinor: z.number() })
    ),
    notConfirmedWithoutAmount: z.number(),
    recordingSince: z.string().optional(),
    partial: z.boolean().optional(),
    truncated: z.boolean().optional(),
    byAgentOmitted: z.number().optional(),
    byAgent: z.array(AgentRow),
  }),
]);
type Stats = z.infer<typeof Schema>;

const money = (locale: string, currency: string, minor: number): string => {
  try {
    const fmt = new Intl.NumberFormat(locale, { style: "currency", currency });
    // Exponente real de la moneda (JPY 0, KWD 3), no un 100 fijo.
    const exp = fmt.resolvedOptions().maximumFractionDigits ?? 2;
    return fmt.format(minor / 10 ** exp);
  } catch {
    return `${(minor / 100).toFixed(2)} ${currency}`;
  }
};

export const BuyerApprovalsCard = (): React.ReactElement | null => {
  const t = useT().comprasPendientes;
  const locale = useLocale();
  const q = useQuery({
    queryKey: ["compras-pendientes", "30d"],
    queryFn: () =>
      apiClient.get(
        "/v1/embed/merchant/buyer-approvals?period=30d",
        Schema
      ) as Promise<Stats>,
    retry: false,
  });

  if (q.isLoading) return null;
  if (q.isError && statusOf(q.error) === 404) return null;
  const d = q.data;
  if (!q.isError && (!d || (!d.measured && d.reason === "demo_store"))) {
    return null;
  }

  let body: React.ReactNode;
  if (d && !d.measured && d.reason === "not_recording") {
    body = <p>{t.notRecording}</p>;
  } else if (
    q.isError ||
    !d ||
    (!d.measured && d.reason !== "not_applicable")
  ) {
    body = (
      <p>
        <strong className="text-gray-500">{t.notMeasured}</strong>
        <span className="mt-1 block text-gray-600">{t.notMeasuredWhy}</span>
      </p>
    );
  } else if (!d.measured) {
    body = <p>{t.notApplicable}</p>;
  } else {
    const p = d.confirmed + d.notConfirmed + d.rejected;
    if (p === 0 && d.requested === 0) {
      body = <p>{t.empty}</p>;
    } else {
      body = (
        <div className="space-y-1">
          {d.notConfirmed > 0 && (
            <p>
              {d.notConfirmed === 1
                ? t.notConfirmedOne
                : fill(t.notConfirmedMany, { n: d.notConfirmed })}
            </p>
          )}
          {d.rejected > 0 && (
            <p>
              {d.rejected === 1
                ? t.rejectedOne
                : fill(t.rejectedMany, { n: d.rejected })}
            </p>
          )}
          {p > 0 && (
            <p>
              {d.confirmationRate !== null
                ? fill(t.rateWithPct, {
                    a: d.confirmed,
                    p,
                    pct: Math.round(d.confirmationRate * 100),
                  })
                : fill(t.rateCounts, { a: d.confirmed, p })}
            </p>
          )}
          {d.notConfirmedValue.map((v) => (
            <p key={v.currency}>
              {fill(t.value, { x: money(locale, v.currency, v.amountMinor) })}
            </p>
          ))}
          {d.notConfirmedWithoutAmount > 0 && (
            <p className="text-xs text-gray-500">{t.withoutAmount}</p>
          )}
          {d.byAgent.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-semibold text-gray-500">{t.byAgent}</p>
              <ul className="list-disc pl-5 text-xs text-gray-600">
                {d.byAgent.map((r, i) => (
                  <li key={`${r.agentClient ?? "none"}-${i}`}>
                    {fill(t.byAgentRow, {
                      agent: r.agentClient ?? t.unidentifiedClient,
                      c: r.confirmed,
                      nc: r.notConfirmed,
                      r: r.rejected,
                    })}
                  </li>
                ))}
              </ul>
              {(d.byAgentOmitted ?? 0) > 0 && (
                <p className="text-xs text-gray-500">
                  {fill(t.byAgentMore, { n: d.byAgentOmitted ?? 0 })}
                </p>
              )}
            </div>
          )}
          {d.partial === true && d.recordingSince && (
            <p className="text-xs text-gray-500">
              {fill(t.partialSince, {
                date: new Date(d.recordingSince).toLocaleDateString(locale),
              })}
            </p>
          )}
          {d.truncated === true && (
            <p className="text-xs text-gray-500">{t.truncated}</p>
          )}
        </div>
      );
    }
  }

  return (
    <section
      data-testid="buyer-approvals-card"
      aria-labelledby="buyer-approvals-title"
      className="mx-6 mt-6 max-w-4xl rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-800"
    >
      <h2
        id="buyer-approvals-title"
        className="mb-2 text-sm font-semibold text-gray-700"
      >
        {t.title}
      </h2>
      {body}
    </section>
  );
};
