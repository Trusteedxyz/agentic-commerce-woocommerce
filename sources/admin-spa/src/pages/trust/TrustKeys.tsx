/**
 * TrustKeys — displays signing key status for the merchant.
 *
 * Calls GET /v1/embed/trust/keys and shows:
 * - Active key card with kid and rotation date
 * - Grace-period retired keys table (if any)
 * - Warning when rotation is overdue (>90 days)
 */
import React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  KeysStatusSchema,
  ApiClientError,
} from "@agenticmcpstores/merchant-contracts";
import { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { useT, useLocale, type Locale } from "../../lib/i18n.js";
import { formatUtcDateTime } from "../../lib/dateFormat.js";

type KeysStatus = z.infer<typeof KeysStatusSchema>;

const formatDate = (iso: string | null, locale: Locale): string =>
  iso ? formatUtcDateTime(iso, locale, { dateStyle: "medium" }) : "—";

const CardSkeleton = ({
  ariaLabel,
}: {
  ariaLabel: string;
}): React.ReactElement => (
  <div
    className="h-24 animate-pulse rounded-lg bg-gray-100"
    role="status"
    aria-label={ariaLabel}
  />
);

const TrustKeys = (): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const { data, isLoading, isError, error } = useQuery<KeysStatus | null>({
    queryKey: ["trust-keys"],
    queryFn: async (): Promise<KeysStatus | null> => {
      try {
        return (await apiClient.get(
          "/v1/embed/trust/keys",
          KeysStatusSchema
        )) as KeysStatus;
      } catch (e) {
        // 404 no_active_key is the expected state for a store that has not
        // activated its trust seal yet — surface it as an empty-state, not
        // an error alert.
        if (e instanceof ApiClientError && e.status === 404) return null;
        throw e;
      }
    },
    retry: false,
  });

  const notActivated = !isLoading && !isError && data === null;
  const isOverdue = (data?.daysSinceRotation ?? 0) > 90;

  return (
    <div className="p-6 max-w-2xl">
      {/* Descripción para el comercio */}
      <div className="mb-5 rounded-lg border border-green-100 bg-green-50 px-5 py-4">
        <p className="text-sm leading-relaxed text-green-800">
          {t.trustKeys.description}
        </p>
      </div>

      {isLoading && <CardSkeleton ariaLabel={t.trustKeys.ariaLoading} />}

      {isError && (
        <div
          className="rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {t.trustKeys.errorLoading}{" "}
          {error instanceof Error ? error.message : t.common.errorUnknown}
        </div>
      )}

      {notActivated && (
        <div
          className="rounded-lg border border-blue-100 bg-blue-50 px-5 py-4"
          role="status"
        >
          <p className="text-sm font-semibold text-blue-900">
            {t.trustKeys.notActivatedTitle}
          </p>
          <p className="mt-1 text-sm text-blue-800">
            {t.trustKeys.notActivatedDesc}
          </p>
        </div>
      )}

      {data && (
        <>
          {/* Rotation warning */}
          {isOverdue && (
            <div
              className="mb-4 rounded border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-800"
              role="status"
            >
              {t.trustKeys.overdueWarning.replace(
                "{{days}}",
                String(data.daysSinceRotation)
              )}
            </div>
          )}

          {/* Active key card */}
          <div className="mb-6 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-base font-semibold text-gray-900">
              {t.trustKeys.activeKeyTitle}
            </h3>
            <dl className="space-y-2 text-sm">
              <div className="flex gap-2">
                <dt className="w-40 shrink-0 font-medium text-gray-500">
                  {t.trustKeys.fieldIdentifier}
                </dt>
                <dd className="font-mono text-gray-900">{data.activeKid}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-40 shrink-0 font-medium text-gray-500">
                  {t.trustKeys.fieldLastRenewal}
                </dt>
                <dd className="text-gray-900">
                  {formatDate(data.lastRotatedAt, locale)}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-40 shrink-0 font-medium text-gray-500">
                  {t.trustKeys.fieldDaysActive}
                </dt>
                <dd className="text-gray-900">
                  {data.daysSinceRotation !== null
                    ? `${data.daysSinceRotation} ${t.trustKeys.fieldDaysActiveSuffix}`
                    : "—"}
                </dd>
              </div>
            </dl>
          </div>

          {/* Grace period keys */}
          {data.retiredGraceKids.length > 0 && (
            <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-100 px-5 py-3">
                <h3 className="text-sm font-semibold text-gray-900">
                  {t.trustKeys.retiredKeysTitle}
                </h3>
              </div>
              <table
                className="min-w-full text-sm"
                aria-label={t.trustKeys.retiredKeysAriaLabel}
              >
                <thead>
                  <tr className="text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                    <th className="px-5 pb-2 pt-3">
                      {t.trustKeys.retiredColIdentifier}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.retiredGraceKids.map((kid) => (
                    <tr key={kid} className="hover:bg-gray-50">
                      <td className="px-5 py-2 font-mono text-gray-700">
                        {kid}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default TrustKeys;
