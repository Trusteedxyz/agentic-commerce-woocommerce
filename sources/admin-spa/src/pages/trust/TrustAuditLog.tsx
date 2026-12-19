/**
 * TrustAuditLog — paginated, filterable audit log with chain integrity banner.
 *
 * Calls GET /v1/embed/trust/audit and supports:
 * - Filter by agentId, source, from/to dates
 * - Infinite scroll via "Cargar mas"
 * - Chain integrity banner (green=ok / red=broken)
 * - Skeleton + error states
 */
import React, { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { AuditLogQueryResponseSchema } from "@agenticmcpstores/merchant-contracts";
import { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { useT } from "../../lib/i18n.js";
import {
  auditAgentLabel,
  auditEventLabel,
  auditFailReasonLabel,
  auditOutcomeIsOk,
  auditOutcomeLabel,
  auditSourceLabel,
} from "../../lib/auditEntry.js";

const LOCALE_TAG = (() => {
  try {
    const w = window as unknown as {
      __AMCP_CONFIG__?: { locale?: string };
      __AMCP_PS_CONFIG__?: { locale?: string };
    };
    const raw =
      w.__AMCP_CONFIG__?.locale ??
      w.__AMCP_PS_CONFIG__?.locale ??
      navigator.language ??
      "en";
    return raw.split(/[-_]/)[0].toLowerCase() === "es" ? "es-ES" : "en-GB";
  } catch {
    return "en-GB";
  }
})();

type AuditLogQueryResponse = z.infer<typeof AuditLogQueryResponseSchema>;
type AuditLogEntry = AuditLogQueryResponse["items"][number];
type AuditSource =
  | "todos"
  | "portal"
  | "shopify-embed"
  | "wp-embed"
  | "api"
  | "mcp"
  | "webhook";

const UTC_FORMATTER = new Intl.DateTimeFormat(LOCALE_TAG, {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "UTC",
});

const formatUtc = (iso: string): string => {
  try {
    return UTC_FORMATTER.format(new Date(iso));
  } catch {
    return iso;
  }
};

const SOURCE_CLASSES: Record<string, string> = {
  portal: "bg-gray-100 text-gray-700",
  "shopify-embed": "bg-green-50 text-green-700",
  "wp-embed": "bg-blue-50 text-blue-700",
  api: "bg-yellow-50 text-yellow-700",
  mcp: "bg-purple-50 text-purple-700",
  webhook: "bg-orange-50 text-orange-700",
};

const SourceBadge = ({
  entry,
  t,
}: {
  entry: AuditLogEntry;
  t: ReturnType<typeof useT>;
}): React.ReactElement => (
  <span
    className={`rounded-full px-2 py-0.5 text-xs font-medium ${SOURCE_CLASSES[entry.source] ?? "bg-gray-100 text-gray-700"}`}
  >
    {auditSourceLabel(entry, t)}
  </span>
);

// Verde para lo que no es un fallo (incluida la consulta pública de un agente:
// mirar el catálogo sin credencial es lo normal), rojo para los rechazos. El
// motivo del rechazo, si lo hay, va debajo.
const OutcomeBadge = ({
  entry,
  t,
}: {
  entry: AuditLogEntry;
  t: ReturnType<typeof useT>;
}): React.ReactElement => {
  const reason = auditFailReasonLabel(entry, t);
  return (
    <>
      <span
        className={`rounded-full px-2 py-0.5 text-xs font-medium ${auditOutcomeIsOk(entry) ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
      >
        {auditOutcomeLabel(entry, t)}
      </span>
      {reason && <div className="mt-1 text-xs text-gray-500">{reason}</div>}
    </>
  );
};

const RowSkeleton = (): React.ReactElement => (
  <tr>
    {Array.from({ length: 5 }).map((_, i) => (
      <td key={i} className="px-4 py-2">
        <div className="h-4 animate-pulse rounded bg-gray-100" />
      </td>
    ))}
  </tr>
);

/**
 * URL del registro con los filtros. Las fechas del `<input type="date">` son
 * días; la tabla pinta las horas en UTC, así que «desde» empieza a las 00:00
 * UTC y «hasta» acaba a las 23:59:59.999 UTC del día elegido (antes cortaba a
 * las 00:00 y el propio día quedaba fuera).
 */
export const buildAuditUrl = (
  agentId: string,
  source: AuditSource,
  from: string,
  to: string,
  cursor: string | null
): string => {
  const params = new URLSearchParams();
  params.set("limit", "20");
  const agent = agentId.trim();
  if (agent) params.set("agentId", agent);
  if (source !== "todos") params.set("source", source);
  if (from) params.set("from", `${from}T00:00:00.000Z`);
  if (to) params.set("to", `${to}T23:59:59.999Z`);
  if (cursor) params.set("cursor", cursor);
  return `/v1/embed/trust/audit?${params.toString()}`;
};

const TrustAuditLog = (): React.ReactElement => {
  const t = useT();
  const [agentId, setAgentId] = useState("");
  const [source, setSource] = useState<AuditSource>("todos");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [accumulated, setAccumulated] = useState<AuditLogEntry[]>([]);

  const url = buildAuditUrl(agentId, source, from, to, cursor);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["trust-audit", agentId, source, from, to, cursor],
    queryFn: (): Promise<AuditLogQueryResponse> =>
      apiClient.get(
        url,
        AuditLogQueryResponseSchema
      ) as Promise<AuditLogQueryResponse>,
    placeholderData: (prev: AuditLogQueryResponse | undefined) => prev,
  });

  const resetFilters = useCallback(
    (
      setter: React.Dispatch<React.SetStateAction<string>>,
      value: string
    ): void => {
      setter(value);
      setCursor(null);
      setAccumulated([]);
    },
    []
  );

  const resetSource = useCallback((value: AuditSource): void => {
    setSource(value);
    setCursor(null);
    setAccumulated([]);
  }, []);

  React.useEffect(() => {
    if (data?.items) {
      if (cursor === null) {
        setAccumulated(data.items);
      } else {
        setAccumulated((prev) => {
          const existingIds = new Set(prev.map((e) => e.id));
          const newItems = data.items.filter((e) => !existingIds.has(e.id));
          return [...prev, ...newItems];
        });
      }
    }
  }, [data, cursor]);

  const handleLoadMore = (): void => {
    if (data?.nextCursor) setCursor(data.nextCursor);
  };

  const displayItems =
    accumulated.length > 0 ? accumulated : (data?.items ?? []);
  const integrity = data?.chainIntegrity;

  return (
    <div className="p-6 max-w-5xl">
      {/* Descripción para el comercio */}
      <div className="mb-5 rounded-lg border border-amber-100 bg-amber-50 px-5 py-4">
        <p className="text-sm leading-relaxed text-amber-800">
          {t.trustAuditLog.bookDescription}
        </p>
      </div>

      {/* Chain integrity banner */}
      {integrity && (
        <div
          className={`mb-4 flex items-center gap-2 rounded border px-4 py-2 text-sm ${
            integrity.verified
              ? "border-green-300 bg-green-50 text-green-800"
              : "border-red-300 bg-red-50 text-red-700"
          }`}
          role="status"
        >
          <span
            className={`inline-block h-2 w-2 rounded-full ${integrity.verified ? "bg-green-500" : "bg-red-500"}`}
          />
          {integrity.verified
            ? t.trustAuditLog.integrityVerified
            : t.trustAuditLog.integrityError}
          {/* `integrity.note` no se pinta: es una nota técnica de la API, en
              inglés, que al comerciante no le dice nada. */}
        </div>
      )}

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder={t.trustAuditLog.filterAgentId}
          value={agentId}
          onChange={(e) => resetFilters(setAgentId, e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.trustAuditLog.filterAgentIdAria}
        />
        <select
          value={source}
          onChange={(e) => resetSource(e.target.value as AuditSource)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.trustAuditLog.filterSourceAria}
        >
          <option value="todos">{t.trustAuditLog.filterSource}</option>
          {/* Mismas etiquetas que la columna «Origen» de la tabla. */}
          <option value="mcp">{t.auditEntry.sourceMcp}</option>
          <option value="wp-embed">{t.auditEntry.sourceWp}</option>
          <option value="shopify-embed">{t.auditEntry.sourceShopify}</option>
          <option value="portal">{t.auditEntry.sourcePortal}</option>
          <option value="webhook">{t.auditEntry.sourceWebhook}</option>
          <option value="api">{t.auditEntry.sourceApi}</option>
        </select>
        <input
          type="date"
          value={from}
          onChange={(e) => resetFilters(setFrom, e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.trustAuditLog.filterDateFrom}
        />
        <input
          type="date"
          value={to}
          onChange={(e) => resetFilters(setTo, e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.trustAuditLog.filterDateTo}
        />
      </div>

      {/* Error */}
      {isError && (
        <div
          className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {t.trustAuditLog.errorLoading}{" "}
          {error instanceof Error ? error.message : t.common.errorUnknown}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table
          className="min-w-full divide-y divide-gray-200 text-sm"
          aria-label={t.trustAuditLog.tableLabel}
        >
          <thead>
            <tr className="text-left text-xs font-medium uppercase tracking-wide text-gray-500">
              <th className="px-4 pb-3 pt-4">{t.trustAuditLog.colDate}</th>
              <th className="px-4 pb-3 pt-4">{t.trustAuditLog.colSource}</th>
              <th className="px-4 pb-3 pt-4">{t.trustAuditLog.colOutcome}</th>
              <th className="px-4 pb-3 pt-4">{t.trustAuditLog.colTool}</th>
              <th className="px-4 pb-3 pt-4">{t.trustAuditLog.colAgentId}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => <RowSkeleton key={i} />)}
            {!isLoading &&
              displayItems.map((entry) => (
                <tr
                  key={entry.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-4 py-2 text-gray-500">
                    {formatUtc(entry.createdAt)}
                  </td>
                  <td className="px-4 py-2">
                    <SourceBadge entry={entry} t={t} />
                  </td>
                  <td className="px-4 py-2">
                    <OutcomeBadge entry={entry} t={t} />
                  </td>
                  <td className="px-4 py-2 text-gray-700">
                    {auditEventLabel(entry, t)}
                  </td>
                  <td className="px-4 py-2 text-gray-700">
                    {auditAgentLabel(entry, t)}
                  </td>
                </tr>
              ))}
            {!isLoading && displayItems.length === 0 && !isError && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-6 text-center text-sm text-gray-500"
                >
                  {t.trustAuditLog.noEntries}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Load more */}
      {data?.nextCursor && (
        <div className="mt-4 flex justify-center">
          <button
            onClick={handleLoadMore}
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {t.trustAuditLog.loadMore}
          </button>
        </div>
      )}
    </div>
  );
};

export default TrustAuditLog;
