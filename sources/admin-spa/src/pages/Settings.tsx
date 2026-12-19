import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MerchantCheckoutConfigSchema } from "@agenticmcpstores/merchant-contracts";
import { z } from "zod";
import { apiClient } from "../lib/apiClient.js";
import { useT } from "../lib/i18n.js";
import { McpToolsPanel } from "../components/McpToolsPanel.js";
import { isWordPressHost } from "../lib/host.js";

type CheckoutConfig = z.infer<typeof MerchantCheckoutConfigSchema>;

const MerchantConfigSchema = z.object({
  fallbackMode: z
    .enum(["strict", "balanced", "permissive"])
    .default("balanced"),
});
type MerchantConfig = z.infer<typeof MerchantConfigSchema>;

const ConfigSkeleton = (): React.ReactElement => (
  <div className="space-y-3">
    {Array.from({ length: 3 }).map((_, i) => (
      <div key={i} className="h-12 animate-pulse rounded-lg bg-gray-100" />
    ))}
  </div>
);

const Settings = (): React.ReactElement => {
  const t = useT();
  const qc = useQueryClient();
  // En WordPress el modo de fallo lo aplica el plugin con su propia opción.
  const isWp = isWordPressHost();
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const FALLBACK_OPTIONS: {
    value: MerchantConfig["fallbackMode"];
    label: string;
    hint: string;
  }[] = [
    {
      value: "balanced",
      label: t.settings.optionBalanced,
      hint: t.settings.optionBalancedHint,
    },
    {
      value: "strict",
      label: t.settings.optionStrict,
      hint: t.settings.optionStrictHint,
    },
    {
      value: "permissive",
      label: t.settings.optionPermissive,
      hint: t.settings.optionPermissiveHint,
    },
  ];

  const RAIL_LABEL: Record<string, string> = {
    "stripe-connect": t.settings.railStripe,
    x402: t.settings.railX402,
    acp: t.settings.railAcp,
    paypal: t.settings.railPaypal,
    eidas: t.settings.railEidas,
  };

  const checkoutQuery = useQuery<CheckoutConfig>({
    queryKey: ["merchant-checkout-config"],
    queryFn: (): Promise<CheckoutConfig> =>
      apiClient.get(
        "/v1/embed/merchant/checkout/config",
        MerchantCheckoutConfigSchema
      ) as Promise<CheckoutConfig>,
  });

  const merchantConfigQuery = useQuery<MerchantConfig>({
    queryKey: ["merchant-config"],
    enabled: !isWp,
    queryFn: (): Promise<MerchantConfig> =>
      apiClient.get(
        "/v1/embed/merchant/config",
        MerchantConfigSchema
      ) as Promise<MerchantConfig>,
  });

  const [localMode, setLocalMode] = useState<
    MerchantConfig["fallbackMode"] | null
  >(null);
  const activeMode =
    localMode ?? merchantConfigQuery.data?.fallbackMode ?? "balanced";
  const activeHint =
    FALLBACK_OPTIONS.find((o) => o.value === activeMode)?.hint ?? "";

  const fallbackMutation = useMutation({
    mutationFn: (mode: MerchantConfig["fallbackMode"]) =>
      apiClient.put(
        "/v1/embed/merchant/config",
        { fallbackMode: mode },
        z.unknown()
      ),
    onMutate: (mode) => {
      setLocalMode(mode);
      setSuccessMsg(null);
      setErrorMsg(null);
    },
    onSuccess: () => {
      setSuccessMsg(t.settings.configSaved);
      void qc.invalidateQueries({ queryKey: ["merchant-config"] });
      setTimeout(() => setSuccessMsg(null), 4000);
    },
    onError: (err) => {
      setErrorMsg(
        `${t.settings.errorSavingConfig} ${err instanceof Error ? err.message : t.common.errorUnknown}`
      );
      setLocalMode(null);
    },
  });

  const checkoutData = checkoutQuery.data;
  const enabledRails = new Set(
    (checkoutData?.rules ?? []).filter((r) => r.enabled).map((r) => r.rail)
  );
  const sortedRails =
    (checkoutData?.railsPriority?.length ?? 0) > 0
      ? (checkoutData?.railsPriority ?? [])
      : (checkoutData?.rules ?? []).map((r) => r.rail);

  return (
    <div className="max-w-3xl space-y-6 p-6">
      <h1 className="text-xl font-semibold text-gray-900">
        {t.settings.title}
      </h1>

      {/* ── Modo de fallo ── */}
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-6 py-4">
          <h2 className="font-semibold text-gray-900">
            {t.settings.failureModeSection}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {isWp
              ? t.settings.failureModeWpDesc
              : t.settings.failureModeSectionDesc}
          </p>
        </div>
        <div className="space-y-3 p-6">
          {isWp && (
            <p className="text-sm text-gray-700">
              {t.settings.failureModeWpPre}
              <a
                href="admin.php?page=agenticmcp-settings"
                className="font-semibold text-blue-600 underline"
              >
                {t.settings.failureModeWpLink}
              </a>
              {t.settings.failureModeWpPost}
            </p>
          )}
          {successMsg && (
            <div className="rounded border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800">
              {successMsg}
            </div>
          )}
          {errorMsg && (
            <div
              className="rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
              role="alert"
            >
              {errorMsg}
            </div>
          )}
          {isWp ? null : merchantConfigQuery.isLoading ? (
            <div className="h-10 animate-pulse rounded bg-gray-100" />
          ) : (
            <div className="space-y-2">
              <select
                value={activeMode}
                disabled={fallbackMutation.isPending}
                onChange={(e) =>
                  fallbackMutation.mutate(
                    e.target.value as MerchantConfig["fallbackMode"]
                  )
                }
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-60"
              >
                {FALLBACK_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {activeHint && (
                <p className="text-xs text-gray-500">{activeHint}</p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ── Herramientas MCP servidas ──
          Va en Ajustes, y no en una sección nueva, a propósito: una sección
          propia exigiría tocar el menú de los cuatro plugins host (PHP, XML,
          Python) y esperar a que el comerciante los actualice. Aquí llega con
          el bundle. Es además la contraparte de «Ajustes → Config MCP» del
          panel de Trusteed, que es lo que cita la receta del hallazgo C1. */}
      <McpToolsPanel />

      {/* ── Configuración de cobro ── */}
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-6 py-4">
          <h2 className="font-semibold text-gray-900">
            {t.settings.paymentSection}
          </h2>
        </div>
        <div className="p-6">
          <div className="mb-4 rounded border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
            {t.settings.paymentSectionNotice}
          </div>

          {checkoutQuery.isError && (
            <div
              className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
              role="alert"
            >
              {t.settings.paymentErrorLoading}{" "}
              {checkoutQuery.error instanceof Error
                ? checkoutQuery.error.message
                : t.common.errorUnknown}
            </div>
          )}

          {checkoutQuery.isLoading ? (
            <ConfigSkeleton />
          ) : sortedRails.length === 0 ? (
            <div className="rounded border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
              {t.settings.paymentNoRails}
            </div>
          ) : (
            <div className="space-y-2">
              <p className="mb-3 text-sm font-semibold text-gray-800">
                {t.settings.paymentOrder}
              </p>
              {sortedRails.map((rail, idx) => {
                const rule = checkoutData?.rules.find((r) => r.rail === rail);
                const isEnabled = enabledRails.has(rail);
                return (
                  <div
                    key={rail}
                    className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-500">
                      {idx + 1}
                    </span>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-800">
                        {RAIL_LABEL[rail] ?? rail}
                      </p>
                      <p className="text-xs text-gray-400">
                        {isEnabled
                          ? t.settings.paymentRailEnabled
                          : t.settings.paymentRailDisabled}
                        {rule?.minAmount != null &&
                          ` · ${t.settings.paymentRailMin.replace("{{amount}}", String(rule.minAmount))}`}
                        {rule?.maxAmount != null &&
                          ` · ${t.settings.paymentRailMax.replace("{{amount}}", String(rule.maxAmount))}`}
                        {(rule?.currencyAllowlist?.length ?? 0) > 0 &&
                          ` · ${t.settings.paymentRailCurrencies.replace("{{currencies}}", rule!.currencyAllowlist.join(", "))}`}
                      </p>
                    </div>
                  </div>
                );
              })}
              <p className="mt-2 text-xs text-gray-400">
                {t.settings.paymentChangeNote}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Settings;
