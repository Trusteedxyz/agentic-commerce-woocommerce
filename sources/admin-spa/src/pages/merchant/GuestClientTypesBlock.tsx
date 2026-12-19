/**
 * «Tipos de Client» de las compras de invitado: el comerciante bloquea tipos
 * enteros (ChatGPT, Claude, scripts…) sin tocar las credenciales una a una.
 *
 * Honesto por diseño: el tipo lo DECLARA el propio cliente (User-Agent), así
 * que frena a quien no lo falsifica. El interruptor sólo RESTRINGE.
 */
import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  GUEST_CLIENT_TYPES,
  GuestCheckoutSettingSchema,
  type AgentClientLabel,
  type GuestCheckoutSetting,
} from "@agenticmcpstores/merchant-contracts";
import { apiClient } from "../../lib/apiClient.js";
import { useT } from "../../lib/i18n.js";

const SETTING_PATH = "/v1/embed/merchant/guest-checkout";
const BROAD_TYPES: readonly AgentClientLabel[] = ["unknown", "other"];

interface GuestItem {
  readonly calls30d: number;
  readonly client: { readonly label: string };
}

interface Props {
  readonly setting: Omit<GuestCheckoutSetting, "blockedClients"> & {
    readonly blockedClients?: readonly AgentClientLabel[];
  };
  readonly items: readonly GuestItem[];
}

interface Totals {
  readonly credentials: number;
  readonly calls: number;
}

const totalsFor = (
  items: readonly GuestItem[],
  label: AgentClientLabel
): Totals =>
  items
    .filter((i) => i.client.label === label)
    .reduce(
      (acc, i) => ({
        credentials: acc.credentials + 1,
        calls: acc.calls + i.calls30d,
      }),
      { credentials: 0, calls: 0 }
    );

const fill = (tpl: string, count: number): string =>
  tpl.replace("{{count}}", String(count));

const nextBlocked = (
  blocked: readonly AgentClientLabel[],
  label: AgentClientLabel
): AgentClientLabel[] =>
  blocked.includes(label)
    ? blocked.filter((b) => b !== label)
    : [...blocked, label];

const GuestClientTypesBlock = ({
  setting,
  items,
}: Props): React.ReactElement => {
  const t = useT();
  const g = t.guestCheckout;
  const names = t.clientLabels as Record<string, string>;
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: (blockedClients: AgentClientLabel[]) =>
      apiClient.put(
        SETTING_PATH,
        { blockedClients },
        GuestCheckoutSettingSchema
      ),
    onSuccess: (next) => {
      queryClient.setQueryData(["guest-checkout-setting"], next);
    },
  });

  const blocked: readonly AgentClientLabel[] = setting.blockedClients ?? [];
  const off = !setting.merchantEnabled;
  const broadBlocked = BROAD_TYPES.some((b) => blocked.includes(b));

  return (
    <div className="mb-5" data-testid="guest-client-types">
      <h4 className="mb-1 text-sm font-semibold text-gray-900">
        {g.clientTypesHeading}
      </h4>
      <p className="mb-3 text-sm text-gray-600">{g.clientTypesIntro}</p>
      <p className="mb-3 rounded border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-800">
        {g.clientTypesHonesty}
      </p>
      {off && (
        <p className="mb-3 text-sm text-gray-500">{g.clientTypesDisabled}</p>
      )}
      {broadBlocked && (
        <p className="mb-3 text-sm text-amber-700">{g.clientTypesBroadWarn}</p>
      )}
      {save.isError && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {g.saveError}
        </p>
      )}
      <ul className="divide-y divide-gray-100 rounded border border-gray-200">
        {GUEST_CLIENT_TYPES.map((label) => {
          const isBlocked = blocked.includes(label);
          const totals = totalsFor(items, label);
          return (
            <li
              key={label}
              className="flex items-center justify-between gap-3 px-3 py-2"
            >
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {names[label]}
                </p>
                <p className="text-xs text-gray-500">
                  {g.clientTypeDesc[label]}
                </p>
                <p className="text-xs text-gray-500">
                  {fill(
                    totals.credentials === 1
                      ? g.clientTypeCredOne
                      : g.clientTypeCredMany,
                    totals.credentials
                  )}
                  {" · "}
                  {fill(
                    totals.calls === 1
                      ? g.clientTypeCallOne
                      : g.clientTypeCallMany,
                    totals.calls
                  )}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isBlocked}
                aria-label={`${g.clientTypeBlock}: ${names[label]}`}
                disabled={off || save.isPending}
                onClick={() => save.mutate(nextBlocked(blocked, label))}
                className={`rounded border px-3 py-1 text-xs font-medium disabled:opacity-50 ${
                  isBlocked
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-gray-300 bg-white text-gray-700"
                }`}
              >
                {isBlocked ? g.clientTypeBlocked : g.clientTypeBlock}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default GuestClientTypesBlock;
