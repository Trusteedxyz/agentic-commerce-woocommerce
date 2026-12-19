import React from "react";
import { useQuery } from "@tanstack/react-query";
import { MerchantCheckoutConfigSchema } from "@agenticmcpstores/merchant-contracts";
import type { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { useT } from "../../lib/i18n.js";

type CheckoutConfig = z.infer<typeof MerchantCheckoutConfigSchema>;

const RAIL_LABELS: Record<string, string> = {
  "stripe-connect": "Stripe Connect",
  x402: "x402",
  acp: "ACP",
  paypal: "PayPal",
  eidas: "eIDAS",
};

const MerchantCheckoutConfig = (): React.ReactElement => {
  const t = useT();

  const { data, isLoading, isError, error } = useQuery<CheckoutConfig>({
    queryKey: ["merchant-checkout-config"],
    queryFn: (): Promise<CheckoutConfig> =>
      apiClient.get(
        "/v1/embed/merchant/checkout/config",
        MerchantCheckoutConfigSchema
      ) as Promise<CheckoutConfig>,
  });

  const enabledRails = new Set(
    (data?.rules ?? []).filter((r) => r.enabled).map((r) => r.rail)
  );

  // Rails actually configured for this store: prefer the explicit priority list,
  // otherwise derive from the configured rules. Do NOT fabricate a default rail
  // list — an empty result renders a "no rails configured" empty-state (mirrors
  // Settings.tsx) instead of inventing 5 rails the store never set up.
  const orderedRails: string[] =
    (data?.railsPriority?.length ?? 0) > 0
      ? (data?.railsPriority ?? [])
      : (data?.rules ?? []).map((r) => r.rail);

  return (
    <div className="p-6 max-w-2xl">
      <p className="mb-5 text-sm text-gray-500">
        {t.merchantCheckoutConfig.description}
      </p>

      {isError && (
        <div
          className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {t.merchantCheckoutConfig.errorLoading}{" "}
          {error instanceof Error ? error.message : t.common.errorUnknown}
        </div>
      )}

      {isLoading && (
        <div
          className="space-y-3"
          role="status"
          aria-label={t.merchantCheckoutConfig.ariaLoading}
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-12 animate-pulse rounded-lg bg-gray-100"
            />
          ))}
        </div>
      )}

      {/* El comentario de arriba prometía este estado vacío desde que se
          escribió —«an empty result renders a "no rails configured"
          empty-state»— y el JSX no lo pintaba: una tienda sin rails veía una
          lista vacía sin explicación. La copia ya existía en los dos idiomas
          (`noRails`) y no la leía nadie. */}
      {!isLoading && !isError && orderedRails.length === 0 && (
        <p className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
          {t.merchantCheckoutConfig.noRails}
        </p>
      )}

      {!isLoading && !isError && orderedRails.length > 0 && (
        <ul
          className="space-y-3"
          aria-label={t.merchantCheckoutConfig.railsAriaLabel}
        >
          {orderedRails.map((rail) => {
            const enabled = enabledRails.has(rail as never);
            return (
              <li
                key={rail}
                className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm"
              >
                <span className="font-medium text-gray-800">
                  {RAIL_LABELS[rail] ?? rail}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    enabled
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {enabled
                    ? t.merchantCheckoutConfig.enabled
                    : t.merchantCheckoutConfig.disabled}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default MerchantCheckoutConfig;
