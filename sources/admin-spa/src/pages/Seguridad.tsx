import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  KeysStatusSchema,
  AuditLogQueryResponseSchema,
  ApiClientError,
} from "@agenticmcpstores/merchant-contracts";
import { z } from "zod";
import { apiClient } from "../lib/apiClient.js";
import { useT, useLocale, type Locale } from "../lib/i18n.js";
import { formatUtcDateTime } from "../lib/dateFormat.js";
import {
  auditEventLabel,
  auditFailReasonLabel,
  auditIsAgent,
  auditOutcomeLabel,
  auditSourceLabel,
} from "../lib/auditEntry.js";

type KeysStatus = z.infer<typeof KeysStatusSchema>;
type AuditLogResponse = z.infer<typeof AuditLogQueryResponseSchema>;
type AuditEntry = AuditLogResponse["items"][number];

const formatUtc = (iso: string, locale: Locale): string =>
  formatUtcDateTime(iso, locale);

const formatDate = (iso: string | null, locale: Locale): string =>
  iso ? formatUtcDateTime(iso, locale, { dateStyle: "long" }) : "—";

const SOURCE_CLASSES: Record<string, string> = {
  "shopify-embed": "bg-green-50 text-green-700",
  "wp-embed": "bg-blue-50 text-blue-700",
  portal: "bg-gray-100 text-gray-700",
  api: "bg-yellow-50 text-yellow-700",
  mcp: "bg-purple-50 text-purple-700",
  webhook: "bg-orange-50 text-orange-700",
};

const RowSkeleton = (): React.ReactElement => (
  <tr>
    {Array.from({ length: 5 }).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <div className="h-4 animate-pulse rounded bg-gray-100" />
      </td>
    ))}
  </tr>
);

const buildAuditUrl = (cursor: string | null): string => {
  const params = new URLSearchParams({ limit: "25" });
  if (cursor !== null) params.set("cursor", cursor);
  return `/v1/embed/trust/audit?${params.toString()}`;
};

const Seguridad = (): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const [auditCursor, setAuditCursor] = useState<string | null>(null);
  const [accAudit, setAccAudit] = useState<AuditEntry[]>([]);

  const keysQuery = useQuery<KeysStatus | null>({
    queryKey: ["trust-keys-seguridad"],
    queryFn: async (): Promise<KeysStatus | null> => {
      try {
        return (await apiClient.get(
          "/v1/embed/trust/keys",
          KeysStatusSchema
        )) as KeysStatus;
      } catch (e) {
        // 404 no_active_key — store has not activated its trust seal yet.
        // Render an empty-state instead of an error alert.
        if (e instanceof ApiClientError && e.status === 404) return null;
        throw e;
      }
    },
    retry: false,
  });

  const auditUrl = buildAuditUrl(auditCursor);
  const auditQuery = useQuery<AuditLogResponse>({
    queryKey: ["trust-audit-seguridad", auditCursor],
    queryFn: (): Promise<AuditLogResponse> =>
      apiClient.get(
        auditUrl,
        AuditLogQueryResponseSchema
      ) as Promise<AuditLogResponse>,
    placeholderData: (prev: AuditLogResponse | undefined) => prev,
  });

  React.useEffect(() => {
    if (auditQuery.data?.items) {
      if (auditCursor === null) {
        setAccAudit(auditQuery.data.items);
      } else {
        setAccAudit((prev) => {
          const ids = new Set(prev.map((e) => e.id));
          return [
            ...prev,
            ...(auditQuery.data?.items ?? []).filter((e) => !ids.has(e.id)),
          ];
        });
      }
    }
  }, [auditQuery.data, auditCursor]);

  const auditItems =
    accAudit.length > 0 ? accAudit : (auditQuery.data?.items ?? []);
  const chainIntegrity = auditQuery.data?.chainIntegrity ?? null;
  const keysData = keysQuery.data;
  const keysNotActivated =
    !keysQuery.isLoading && !keysQuery.isError && keysData === null;

  return (
    <div className="max-w-5xl space-y-6 p-6">
      <h1 className="text-xl font-semibold text-gray-900">
        {t.seguridad.title}
      </h1>

      {/* ── Protección activa ── */}
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-6 py-4">
          <h2 className="font-semibold text-gray-900">
            {t.seguridad.protectionSection}
          </h2>
        </div>
        <div className="p-6">
          {keysQuery.isError && (
            <div
              className="rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
              role="alert"
            >
              {t.seguridad.errorChecking}{" "}
              {keysQuery.error instanceof Error
                ? keysQuery.error.message
                : t.common.errorUnknown}
            </div>
          )}

          {keysQuery.isLoading && (
            <div className="h-16 animate-pulse rounded-lg bg-gray-100" />
          )}

          {keysNotActivated && (
            <div
              className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3"
              role="status"
            >
              <p className="text-sm font-semibold text-blue-900">
                {t.seguridad.notActivatedTitle}
              </p>
              <p className="mt-1 text-sm text-blue-800">
                {t.seguridad.notActivatedDesc}
              </p>
            </div>
          )}

          {keysData && (
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <svg
                  width="52"
                  height="60"
                  viewBox="0 0 52 60"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M26 2L4 11v16c0 14.4 9.4 27.8 22 31.6C38.6 54.8 48 41.4 48 27V11L26 2z"
                    fill="#e3f5ec"
                    stroke="#1a7f4f"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M16 30l7 7 13-14"
                    stroke="#1a7f4f"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div>
                  <span className="inline-block rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700 mb-1">
                    {t.seguridad.protectionBadge}
                  </span>
                  <p className="text-sm text-gray-500">
                    {t.seguridad.protectionDesc}
                  </p>
                  {keysData.daysSinceRotation !== null && (
                    <p className="mt-1 text-xs text-gray-400">
                      {t.seguridad.lastRenewal.replace(
                        "{{days}}",
                        String(keysData.daysSinceRotation)
                      )}
                      {keysData.lastRotatedAt &&
                        ` (${formatDate(keysData.lastRotatedAt, locale)})`}
                    </p>
                  )}
                </div>
              </div>

              {keysData.retiredGraceKids.length > 0 && (
                <div className="rounded border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                  {t.seguridad.graceKeysNotice.replace(
                    "{{count}}",
                    String(keysData.retiredGraceKids.length)
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ── Historial de actividad ── */}
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-6 py-4">
          <h2 className="font-semibold text-gray-900">
            {t.seguridad.activitySection}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {t.seguridad.activitySectionDesc}
          </p>
        </div>
        <div className="p-6">
          {chainIntegrity && (
            <div
              className={`mb-4 rounded border px-4 py-3 text-sm ${
                chainIntegrity.verified
                  ? "border-green-300 bg-green-50 text-green-800"
                  : "border-yellow-300 bg-yellow-50 text-yellow-800"
              }`}
            >
              {chainIntegrity.verified
                ? t.seguridad.chainOk
                : t.seguridad.chainBroken}
              {/* `chainIntegrity.note` no se pinta: nota técnica de la API,
                  en inglés. */}
            </div>
          )}

          {auditQuery.isError && (
            <div
              className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
              role="alert"
            >
              {t.seguridad.errorLoadingActivity}{" "}
              {auditQuery.error instanceof Error
                ? auditQuery.error.message
                : t.common.errorUnknown}
            </div>
          )}

          {!auditQuery.isError &&
          auditItems.length === 0 &&
          !auditQuery.isLoading ? (
            <div className="flex items-center gap-4">
              <div>
                <p className="font-semibold text-gray-800">
                  {t.seguridad.activityEmpty}
                </p>
                <p className="text-sm text-gray-500">
                  {t.seguridad.activityEmptyDesc}
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table
                className="min-w-full text-sm"
                aria-label={t.seguridad.tableLabel}
              >
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                    <th className="px-4 py-3">{t.seguridad.colWhen}</th>
                    <th className="px-4 py-3">{t.seguridad.colFrom}</th>
                    <th className="px-4 py-3">{t.seguridad.colResult}</th>
                    <th className="px-4 py-3">{t.seguridad.colWhat}</th>
                    <th className="px-4 py-3">{t.seguridad.colBuyerType}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(auditQuery.isLoading ||
                    (auditQuery.isFetching && auditItems.length === 0)) &&
                    Array.from({ length: 5 }).map((_, i) => (
                      <RowSkeleton key={i} />
                    ))}
                  {auditItems.map((entry) => (
                    <tr key={entry.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-500">
                        {formatUtc(entry.createdAt, locale)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            SOURCE_CLASSES[entry.source] ??
                            "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {auditSourceLabel(entry, t)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {auditOutcomeLabel(entry, t)}
                        {auditFailReasonLabel(entry, t) && (
                          <div className="text-xs text-gray-500">
                            {auditFailReasonLabel(entry, t)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {auditEventLabel(entry, t)}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">
                        {/* Una llamada MCP la hace un agente aunque no traiga
                            `agentId` ni tool (la consulta pública sin
                            credencial); antes esas filas salían «persona». */}
                        {auditIsAgent(entry)
                          ? t.seguridad.buyerBot
                          : t.seguridad.buyerHuman}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {auditQuery.data?.nextCursor && (
            <div className="mt-4 text-center">
              <button
                onClick={() =>
                  setAuditCursor(auditQuery.data?.nextCursor ?? null)
                }
                disabled={auditQuery.isFetching}
                className="text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50"
              >
                {auditQuery.isFetching
                  ? t.common.loadingMore
                  : t.seguridad.viewMoreActivity}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Seguridad;
