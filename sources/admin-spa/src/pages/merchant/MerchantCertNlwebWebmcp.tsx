import React, { useState, useCallback, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  MerchantCertificationViewSchema,
  MerchantNlwebStatusSchema,
  MerchantNlwebReindexResponseSchema,
  MerchantWebmcpViewSchema,
} from "@agenticmcpstores/merchant-contracts";
import type { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { useT, useLocale, type Locale } from "../../lib/i18n.js";
import { formatUtcDateTime } from "../../lib/dateFormat.js";

type CertView = z.infer<typeof MerchantCertificationViewSchema>;
type NlwebStatus = z.infer<typeof MerchantNlwebStatusSchema>;
type WebmcpView = z.infer<typeof MerchantWebmcpViewSchema>;

interface Toast {
  id: number;
  message: string;
  type: "success" | "error";
}

const CERT_STATUS_CLASSES: Record<string, string> = {
  active: "bg-green-100 text-green-700",
  expiring_soon: "bg-yellow-100 text-yellow-700",
  expired: "bg-red-100 text-red-700",
  pending: "bg-gray-100 text-gray-500",
  not_applicable: "bg-gray-50 text-gray-400",
};

const NLWEB_STATUS_CLASSES: Record<string, string> = {
  idle: "bg-gray-100 text-gray-600",
  indexing: "bg-blue-100 text-blue-700",
  error: "bg-red-100 text-red-700",
  never_indexed: "bg-gray-50 text-gray-400",
};

const formatUtc = (iso: string | null, locale: Locale): string =>
  iso === null ? "—" : formatUtcDateTime(iso, locale);

const CardShell = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.ReactElement => (
  <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
    <h3 className="mb-4 text-base font-semibold text-gray-900">{title}</h3>
    {children}
  </div>
);

const Badge = ({
  label,
  classes,
}: {
  label: string;
  classes: string;
}): React.ReactElement => (
  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${classes}`}>
    {label}
  </span>
);

const SkeletonCard = (): React.ReactElement => (
  <div className="h-40 animate-pulse rounded-lg bg-gray-100" />
);

const CertificationCard = ({
  t,
}: {
  t: ReturnType<typeof useT>;
}): React.ReactElement => {
  const { data, isLoading, isError } = useQuery<CertView>({
    queryKey: ["merchant-certification"],
    queryFn: (): Promise<CertView> =>
      apiClient.get(
        "/v1/embed/merchant/certification",
        MerchantCertificationViewSchema
      ) as Promise<CertView>,
  });

  if (isLoading) return <SkeletonCard />;

  if (isError)
    return (
      <CardShell title={t.merchantCertNlweb.certTitle}>
        <p className="text-sm text-red-600">{t.merchantCertNlweb.errorCert}</p>
      </CardShell>
    );

  const areas = [
    { key: "eidas", label: "eIDAS" },
    { key: "kyc", label: "KYC" },
    { key: "schemaOrg", label: "Schema.org" },
  ] as const;

  return (
    <CardShell title={t.merchantCertNlweb.certTitle}>
      <ul className="space-y-3">
        {areas.map(({ key, label }) => {
          const area = data?.[key];
          const certLabels = t.merchantCertNlweb.certStatusLabels as Record<
            string,
            string
          >;
          const status = area?.status ?? "";
          return (
            <li key={key} className="flex items-center justify-between">
              <span className="text-sm text-gray-700">{label}</span>
              <Badge
                label={certLabels[status] ?? (status || "—")}
                classes={
                  CERT_STATUS_CLASSES[status] ?? "bg-gray-100 text-gray-500"
                }
              />
            </li>
          );
        })}
      </ul>
    </CardShell>
  );
};

const NlwebCard = ({
  onToast,
  t,
}: {
  onToast: (msg: string, type: "success" | "error") => void;
  t: ReturnType<typeof useT>;
}): React.ReactElement => {
  const locale = useLocale();
  const { data, isLoading, isError } = useQuery<NlwebStatus>({
    queryKey: ["merchant-nlweb-status"],
    queryFn: (): Promise<NlwebStatus> =>
      apiClient.get(
        "/v1/embed/merchant/nlweb/status",
        MerchantNlwebStatusSchema
      ) as Promise<NlwebStatus>,
  });

  const reindexMutation = useMutation({
    mutationFn: () =>
      apiClient.post(
        "/v1/embed/merchant/nlweb/reindex",
        {},
        MerchantNlwebReindexResponseSchema
      ),
    onSuccess: () =>
      onToast(t.merchantCertNlweb.nlwebReindexSuccess, "success"),
    onError: (err: unknown) => {
      const msg =
        err instanceof Error
          ? err.message
          : t.merchantCertNlweb.nlwebReindexError;
      onToast(msg, "error");
    },
  });

  if (isLoading) return <SkeletonCard />;

  if (isError)
    return (
      <CardShell title={t.merchantCertNlweb.nlwebTitle}>
        <p className="text-sm text-red-600">{t.merchantCertNlweb.errorNlweb}</p>
      </CardShell>
    );

  return (
    <CardShell title={t.merchantCertNlweb.nlwebTitle}>
      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-gray-600">
            {t.merchantCertNlweb.nlwebStatus}
          </span>
          <Badge
            label={
              (t.merchantCertNlweb.nlwebStatusLabels as Record<string, string>)[
                data?.status ?? ""
              ] ??
              (data?.status || "—")
            }
            classes={
              NLWEB_STATUS_CLASSES[data?.status ?? ""] ??
              "bg-gray-100 text-gray-500"
            }
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-600">
            {t.merchantCertNlweb.nlwebLastIndex}
          </span>
          <span className="text-gray-700">
            {formatUtc(data?.lastIndexedAt ?? null, locale)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-600">
            {t.merchantCertNlweb.nlwebProductsIndexed}
          </span>
          <span className="text-gray-700">{data?.productsIndexed ?? 0}</span>
        </div>
        {data?.lastError !== null && data?.lastError !== undefined && (
          <p className="text-xs text-red-600">{data.lastError}</p>
        )}
      </div>
      <button
        onClick={() => reindexMutation.mutate()}
        disabled={reindexMutation.isPending || data?.status === "indexing"}
        className="mt-4 rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {reindexMutation.isPending
          ? t.merchantCertNlweb.nlwebReindexing
          : t.merchantCertNlweb.nlwebReindex}
      </button>
    </CardShell>
  );
};

const WebmcpCard = ({
  t,
}: {
  t: ReturnType<typeof useT>;
}): React.ReactElement => {
  const locale = useLocale();
  const { data, isLoading, isError } = useQuery<WebmcpView>({
    queryKey: ["merchant-webmcp"],
    queryFn: (): Promise<WebmcpView> =>
      apiClient.get(
        "/v1/embed/merchant/webmcp",
        MerchantWebmcpViewSchema
      ) as Promise<WebmcpView>,
  });

  if (isLoading) return <SkeletonCard />;

  if (isError)
    return (
      <CardShell title={t.merchantCertNlweb.webmcpTitle}>
        <p className="text-sm text-red-600">
          {t.merchantCertNlweb.errorWebmcp}
        </p>
      </CardShell>
    );

  return (
    <CardShell title={t.merchantCertNlweb.webmcpTitle}>
      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-gray-600">
            {t.merchantCertNlweb.webmcpStatus}
          </span>
          <Badge
            label={
              data?.enabled
                ? t.merchantCertNlweb.webmcpEnabled
                : t.merchantCertNlweb.webmcpDisabled
            }
            classes={
              data?.enabled
                ? "bg-green-100 text-green-700"
                : "bg-gray-100 text-gray-500"
            }
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-600">
            {t.merchantCertNlweb.webmcpAdapter}
          </span>
          <span className="text-gray-700">{data?.detectedAdapter ?? "—"}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-600">
            {t.merchantCertNlweb.webmcpLastConnection}
          </span>
          <span className="text-gray-700">
            {formatUtc(data?.bridgeLastSeenAt ?? null, locale)}
          </span>
        </div>
      </div>
    </CardShell>
  );
};

const MerchantCertNlwebWebmcp = (): React.ReactElement => {
  const t = useT();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextToastId = useRef(0);

  const addToast = useCallback(
    (message: string, type: "success" | "error"): void => {
      const id = ++nextToastId.current;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5_000);
    },
    []
  );

  return (
    <div className="p-6 max-w-2xl">
      {/* Toast region */}
      <div
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2"
        aria-label={t.merchantCertNlweb.notifications}
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            aria-live="polite"
            className={`flex items-center justify-between rounded-lg px-4 py-3 text-sm shadow-md ${
              toast.type === "success"
                ? "bg-green-600 text-white"
                : "bg-red-600 text-white"
            }`}
          >
            <span>{toast.message}</span>
            <button
              onClick={() =>
                setToasts((prev) => prev.filter((x) => x.id !== toast.id))
              }
              className="ml-4 opacity-80 hover:opacity-100"
              aria-label={t.merchantCertNlweb.closeNotification}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        <CertificationCard t={t} />
        <NlwebCard onToast={addToast} t={t} />
        <WebmcpCard t={t} />
      </div>
    </div>
  );
};

export default MerchantCertNlwebWebmcp;
