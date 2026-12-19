/**
 * Compras de invitado: interruptor del comerciante y lista (solo lectura) de
 * las credenciales de invitado de su tienda.
 *
 * Mismo contrato que la pantalla de Shopify (`GuestCheckoutSection.jsx`):
 * `GET/PUT /v1/embed/merchant/guest-checkout` y `GET /v1/embed/merchant/guest-agents`.
 * El interruptor sólo RESTRINGE: la plataforma decide qué tiendas pueden tener
 * credencial de invitado.
 */
import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  GuestAgentsListResponseSchema,
  GuestCheckoutSettingSchema,
} from "@agenticmcpstores/merchant-contracts";
import { apiClient } from "../../lib/apiClient.js";
import { useT, useLocale, type Locale } from "../../lib/i18n.js";
import { formatUtcDateTime } from "../../lib/dateFormat.js";
import { AgentClientBadge } from "../../components/AgentClientBadge.js";
import GuestClientTypesBlock from "./GuestClientTypesBlock.js";

const SETTING_PATH = "/v1/embed/merchant/guest-checkout";
const AGENTS_PATH = "/v1/embed/merchant/guest-agents";

const formatUtc = (iso: string | null, locale: Locale): string =>
  iso ? formatUtcDateTime(iso, locale) : "—";

const GuestCheckoutSection = (): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const g = t.guestCheckout;
  const queryClient = useQueryClient();

  const setting = useQuery({
    queryKey: ["guest-checkout-setting"],
    queryFn: () => apiClient.get(SETTING_PATH, GuestCheckoutSettingSchema),
  });
  const agents = useQuery({
    queryKey: ["guest-agents"],
    queryFn: () => apiClient.get(AGENTS_PATH, GuestAgentsListResponseSchema),
  });

  const toggle = useMutation({
    mutationFn: (enabled: boolean) =>
      apiClient.put(SETTING_PATH, { enabled }, GuestCheckoutSettingSchema),
    onSuccess: (next) => {
      queryClient.setQueryData(["guest-checkout-setting"], next);
    },
  });

  const current = setting.data;
  const items = agents.data?.items ?? [];

  return (
    <section
      className="mt-6 rounded-lg border border-gray-200 bg-white p-5 shadow-sm"
      aria-labelledby="guest-checkout-title"
    >
      <h3
        id="guest-checkout-title"
        className="mb-2 text-sm font-semibold text-gray-900"
      >
        {g.section}
      </h3>
      <p className="mb-4 text-sm text-gray-600">{g.intro}</p>

      {current && !current.platformEnabled && (
        <p className="mb-4 rounded border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          {g.notAvailable}
        </p>
      )}

      {current && current.platformEnabled && (
        <div className="mb-5 space-y-2">
          <p className="text-sm">
            <strong>{g.toggleLabel}:</strong>{" "}
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                current.merchantEnabled
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {current.merchantEnabled ? g.active : g.inactive}
            </span>
          </p>
          <p className="text-sm text-gray-600">
            {current.merchantEnabled ? g.onDesc : g.offDesc}
          </p>
          {toggle.isError && (
            <p role="alert" className="text-sm text-red-700">
              {g.saveError}
            </p>
          )}
          <button
            type="button"
            disabled={toggle.isPending}
            onClick={() => toggle.mutate(!current.merchantEnabled)}
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {current.merchantEnabled ? g.disable : g.enable}
          </button>
        </div>
      )}

      {current && current.platformEnabled && (
        <GuestClientTypesBlock setting={current} items={items} />
      )}

      <h4 className="mb-2 text-sm font-semibold text-gray-900">
        {g.agentsHeading}
      </h4>
      {agents.isError && (
        <p className="text-sm text-amber-700">{g.loadError}</p>
      )}
      {!agents.isError && items.length === 0 && !agents.isLoading && (
        <p className="text-sm text-gray-500">{g.agentsEmpty}</p>
      )}
      {items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead>
              <tr className="text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                <th className="px-3 pb-2">{g.colAgent}</th>
                <th className="px-3 pb-2">{g.colClient}</th>
                <th className="px-3 pb-2">{g.colCalls}</th>
                <th className="px-3 pb-2">{g.colLast}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-2 font-mono text-xs text-gray-600">
                    #{a.id.slice(0, 8)}{" "}
                    {a.revoked && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">
                        {g.revoked}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <AgentClientBadge client={a.client} />
                  </td>
                  <td className="px-3 py-2">{a.calls30d}</td>
                  <td className="px-3 py-2 text-gray-500">
                    {formatUtc(a.lastSeenAt, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default GuestCheckoutSection;
