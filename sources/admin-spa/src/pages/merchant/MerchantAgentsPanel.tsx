import React, { useState, useCallback, useRef } from "react";
import { AgentIdentifier } from "./AgentIdentifier";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  MerchantAgentsListResponseSchema,
  AgentMutationResponseSchema,
  ApiClientError,
} from "@agenticmcpstores/merchant-contracts";
import type { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { useT } from "../../lib/i18n.js";
import GuestCheckoutSection from "./GuestCheckoutSection.js";

type AgentsResponse = z.infer<typeof MerchantAgentsListResponseSchema>;
type AgentView = AgentsResponse["items"][number];

interface Toast {
  id: number;
  message: string;
  type: "success" | "error";
}

// ── Helpers de UI ─────────────────────────────────────────────────────────────

const STATE_CLASSES: Record<string, string> = {
  allow: "bg-green-100 text-green-700",
  probation: "bg-yellow-100 text-yellow-700",
  block: "bg-red-100 text-red-700",
  pending: "bg-gray-100 text-gray-500",
};

const STATE_EMOJI: Record<string, string> = {
  allow: "✅",
  probation: "👁️",
  block: "🚫",
  pending: "⏳",
};

// Una avería nuestra (5xx o `allowlist_unavailable`) nunca se cuenta como «bloqueado».
// El servidor de agentes responde 500 genérico al listar/escribir; el 503 con ese código lo dan las guardas al comprar.
const isServerFault = (err: unknown): boolean =>
  err instanceof ApiClientError &&
  (err.status >= 500 ||
    err.body?.error === "allowlist_unavailable" ||
    err.body?.code === "allowlist_unavailable");

type SignatureStatus = NonNullable<AgentView["signatureStatus"]>;

const SIGNATURE_CLASSES: Record<SignatureStatus, string> = {
  verified: "bg-green-100 text-green-700",
  unverified: "bg-yellow-100 text-yellow-700",
  spoofed: "bg-red-100 text-red-700",
  none: "bg-gray-100 text-gray-600",
};

const RowSkeleton = ({ cols }: { cols: number }): React.ReactElement => (
  <tr>
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <div className="h-4 animate-pulse rounded bg-gray-100" />
      </td>
    ))}
  </tr>
);

const SignatureBadge = ({
  status,
  t,
}: {
  status: AgentView["signatureStatus"];
  t: ReturnType<typeof useT>;
}): React.ReactElement => {
  const id = t.merchantAgentsIdentity;
  // `null`/ausente = no medido: nunca se pinta como «Sin firma» ni como «Verificada».
  if (status === null || status === undefined) {
    return <span className="text-xs text-gray-400">{id.sigNotMeasured}</span>;
  }
  const label: Record<SignatureStatus, [string, string]> = {
    verified: [id.sigVerified, id.sigVerifiedHint],
    unverified: [id.sigUnverified, id.sigUnverifiedHint],
    spoofed: [id.sigSpoofed, id.sigSpoofedHint],
    none: [id.sigNone, id.sigNoneHint],
  };
  return (
    <span
      title={label[status][1]}
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${SIGNATURE_CLASSES[status]}`}
    >
      {label[status][0]}
    </span>
  );
};

// ── Fila de agente ────────────────────────────────────────────────────────────

const AgentRow = ({
  agent,
  isPending,
  onRevoke,
  onProbation,
  onAllow,
  identityView,
  t,
}: {
  agent: AgentView;
  isPending: boolean;
  onRevoke: () => void;
  onProbation: () => void;
  onAllow: () => void;
  identityView: boolean;
  t: ReturnType<typeof useT>;
}): React.ReactElement => {
  const [confirming, setConfirming] = useState(false);
  const id = t.merchantAgentsIdentity;
  const score = agent.agenticTrustScore;
  const trustText =
    score === null
      ? t.merchantAgentsPanel.noData
      : score >= 80
        ? t.merchantAgentsPanel.trustVeryReliable
        : score >= 50
          ? t.merchantAgentsPanel.trustAcceptable
          : t.merchantAgentsPanel.trustLow;
  const trustColor =
    score === null
      ? "#8c9196"
      : score >= 80
        ? "#1a7f4f"
        : score >= 50
          ? "#b27400"
          : "#c0392b";

  const STATE_LABEL: Record<string, string> = {
    allow: t.merchantAgentsPanel.stateCanBuy,
    probation: t.merchantAgentsPanel.stateWatching,
    block: t.merchantAgentsPanel.stateBanned,
    pending: t.merchantAgentsPanel.statePending,
  };

  const state = agent.state;

  return (
    <tr className="hover:bg-gray-50">
      <td className="px-4 py-3">
        <div className="font-medium text-gray-800">
          {agent.displayName ?? t.merchantAgentsPanel.defaultAgentName}
        </div>
        <AgentIdentifier
          agentId={agent.agentId}
          copyLabel={t.merchantAgentsPanel.copyAgentId}
          copiedLabel={t.merchantAgentsPanel.copiedAgentId}
        />
      </td>
      <td className="px-4 py-3">
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATE_CLASSES[state] ?? "bg-gray-100 text-gray-500"}`}
        >
          {STATE_EMOJI[state] ?? ""} {STATE_LABEL[state] ?? state}
        </span>
      </td>
      <td className="px-4 py-3">
        {agent.agenticTrustScore !== null ? (
          <div>
            <div className="text-sm font-bold" style={{ color: trustColor }}>
              {agent.agenticTrustScore}/100
            </div>
            <div className="text-xs" style={{ color: trustColor }}>
              {trustText}
            </div>
          </div>
        ) : (
          <span className="text-xs text-gray-400">
            {t.merchantAgentsPanel.noData}
          </span>
        )}
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {/* Pedidos cobrados en 30 d; `null`/ausente = no medido: no se pinta cifra. */}
        <div>
          {typeof agent.purchasesLast30d !== "number"
            ? t.merchantAgentsPanel.activityNone
            : agent.purchasesLast30d === 0
              ? t.merchantAgentsPanel.purchasesNone
              : agent.purchasesLast30d === 1
                ? t.merchantAgentsPanel.purchasesOne
                : t.merchantAgentsPanel.purchasesMany.replace(
                    "{{count}}",
                    String(agent.purchasesLast30d)
                  )}
        </div>
      </td>
      {identityView && (
        <>
          <td className="px-4 py-3 text-xs text-gray-600">
            {agent.credentialKind === "oauth"
              ? id.credentialOauth
              : agent.credentialKind === "api_key"
                ? id.credentialApiKey
                : id.notMeasured}
          </td>
          <td className="px-4 py-3">
            <SignatureBadge status={agent.signatureStatus} t={t} />
          </td>
          <td
            className="px-4 py-3 text-xs text-gray-600"
            title={id.declaredHint}
          >
            {agent.declaredClient ?? id.declaredNone}
          </td>
          <td className="px-4 py-3 text-xs text-gray-600">
            {typeof agent.blockedAttempts30d !== "number"
              ? id.notMeasured
              : agent.blockedAttempts30d === 0
                ? id.blockedNone
                : agent.blockedAttempts30d === 1
                  ? id.blockedOne
                  : id.blockedMany.replace(
                      "{{count}}",
                      String(agent.blockedAttempts30d)
                    )}
          </td>
        </>
      )}
      <td className="px-4 py-3">
        <div className="flex flex-col gap-1.5">
          {agent.credentialRevoked === true && (
            <span className="text-xs text-gray-600">
              {id.credentialRevoked}
            </span>
          )}
          {confirming && (
            <div
              role="alertdialog"
              className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-800"
            >
              <p className="mb-2">{id.confirmBlock}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setConfirming(false);
                    onRevoke();
                  }}
                  disabled={isPending}
                  className="rounded bg-red-600 px-2 py-1 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {id.confirmBlockYes}
                </button>
                <button
                  onClick={() => setConfirming(false)}
                  className="rounded border border-gray-300 bg-white px-2 py-1 font-semibold text-gray-700 hover:bg-gray-50"
                >
                  {id.confirmCancel}
                </button>
              </div>
            </div>
          )}
          {agent.credentialRevoked !== true &&
            state !== "block" &&
            !confirming && (
              <button
                onClick={() => setConfirming(true)}
                disabled={isPending}
                className="w-full rounded border border-red-200 bg-red-50 px-2 py-1 text-left text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
              >
                {t.merchantAgentsPanel.revokeBtn}
              </button>
            )}
          {agent.credentialRevoked !== true &&
            (state === "allow" || state === "block") && (
              <button
                onClick={onProbation}
                disabled={isPending}
                title={t.merchantAgentsPanel.probationHint}
                className="w-full rounded border border-yellow-200 bg-yellow-50 px-2 py-1 text-left text-xs font-semibold text-yellow-700 hover:bg-yellow-100 disabled:opacity-60"
              >
                {t.merchantAgentsPanel.probationBtn}
              </button>
            )}
          {agent.credentialRevoked !== true &&
            (state === "block" ||
              state === "probation" ||
              state === "pending") && (
              <button
                onClick={onAllow}
                disabled={isPending}
                className="w-full rounded border border-green-200 bg-green-50 px-2 py-1 text-left text-xs font-semibold text-green-700 hover:bg-green-100 disabled:opacity-60"
              >
                {t.merchantAgentsPanel.allowBtn}
              </button>
            )}
        </div>
      </td>
    </tr>
  );
};

// ── Vista principal ───────────────────────────────────────────────────────────

const MerchantAgentsPanel = (): React.ReactElement => {
  const t = useT();
  const qc = useQueryClient();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextToastId = useRef(0);
  const [pendingAgentIds, setPendingAgentIds] = useState<Set<string>>(
    new Set()
  );

  const addToast = useCallback(
    (message: string, type: "success" | "error"): void => {
      const id = ++nextToastId.current;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(
        () => setToasts((prev) => prev.filter((t) => t.id !== id)),
        5_000
      );
    },
    []
  );

  const { data, isLoading, isError, error } = useQuery<AgentsResponse>({
    queryKey: ["merchant-agents"],
    queryFn: (): Promise<AgentsResponse> =>
      apiClient.get(
        "/v1/embed/merchant/agents",
        MerchantAgentsListResponseSchema
      ) as Promise<AgentsResponse>,
  });

  // Builds the useMutation OPTIONS object (no hook call here) so each action can
  // call useMutation directly at the top level — fixed, unconditional hooks
  // instead of the previous makeMutation() helper that called useMutation inside
  // a non-hook function (rules-of-hooks lint disabled). The audit reason is
  // localized + platform-neutral (was hardcoded Spanish "… vía WP Admin").
  const mutationOptions = (
    action: "revoke" | "probation" | "allow",
    successMsg: string
  ) => ({
    mutationFn: (agentId: string) =>
      apiClient.post(
        `/v1/embed/merchant/agents/${encodeURIComponent(agentId)}/${action}`,
        {
          reason: t.merchantAgentsPanel.auditReason.replace(
            "{{action}}",
            action
          ),
        },
        AgentMutationResponseSchema
      ),
    onMutate: (agentId: string) => {
      setPendingAgentIds((prev) => new Set([...prev, agentId]));
    },
    onSuccess: (_data: unknown, agentId: string) => {
      addToast(successMsg, "success");
      setPendingAgentIds((prev) => {
        const next = new Set(prev);
        next.delete(agentId);
        return next;
      });
      void qc.invalidateQueries({ queryKey: ["merchant-agents"] });
    },
    onError: (err: unknown, agentId: string) => {
      setPendingAgentIds((prev) => {
        const next = new Set(prev);
        next.delete(agentId);
        return next;
      });
      addToast(
        isServerFault(err)
          ? t.merchantAgentsIdentity.actionUnavailable
          : err instanceof Error
            ? err.message
            : t.merchantAgentsPanel.toastError,
        "error"
      );
    },
  });

  const revokeMutation = useMutation(
    mutationOptions("revoke", t.merchantAgentsPanel.toastRevoked)
  );
  const probationMutation = useMutation(
    mutationOptions("probation", t.merchantAgentsPanel.toastProbation)
  );
  const allowMutation = useMutation(
    mutationOptions("allow", t.merchantAgentsPanel.toastAllowed)
  );

  const agents = data?.items ?? [];
  // El servidor sólo manda estos campos con la bandera encendida; sin ellos, la tabla es la de siempre.
  const identityView = agents.some((a) => a.credentialKind !== undefined);
  const cols = identityView ? 9 : 5;
  const activos = agents.filter((a) => a.state === "allow").length;
  const vigilados = agents.filter((a) => a.state === "probation").length;
  const vetados = agents.filter((a) => a.state === "block").length;

  return (
    <div className="p-6 max-w-5xl">
      {/* Toast region */}
      <div
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2"
        aria-label={t.merchantAgentsPanel.notifications}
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
              aria-label={t.common.closeNotification}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <h1 className="mb-2 text-xl font-semibold text-gray-900">
        {t.merchantAgentsPanel.title}
      </h1>
      <p className="mb-4 text-sm text-gray-500">
        {t.merchantAgentsPanel.description}
      </p>

      {isError && (
        <div
          className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {isServerFault(error) ? (
            t.merchantAgentsIdentity.listUnavailable
          ) : (
            <>
              {t.merchantAgentsPanel.errorLoading}{" "}
              {error instanceof Error ? error.message : t.common.errorUnknown}
            </>
          )}
        </div>
      )}

      {/* Contadores */}
      {!isLoading && agents.length > 0 && (
        <div className="mb-4 flex gap-6 rounded-lg border border-gray-200 bg-white px-6 py-4 shadow-sm">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-700">{activos}</div>
            <div className="text-xs text-gray-500">
              {t.merchantAgentsPanel.countersCanBuy}
            </div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600">
              {vigilados}
            </div>
            <div className="text-xs text-gray-500">
              {t.merchantAgentsPanel.countersWatching}
            </div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-700">{vetados}</div>
            <div className="text-xs text-gray-500">
              {t.merchantAgentsPanel.countersBanned}
            </div>
          </div>
        </div>
      )}

      {/* Tabla de agentes */}
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table
          className="min-w-full divide-y divide-gray-200 text-sm"
          aria-label={t.merchantAgentsPanel.tableLabel}
        >
          <thead>
            <tr className="text-left text-xs font-medium uppercase tracking-wide text-gray-500">
              <th className="px-4 pb-3 pt-4">{t.merchantAgentsPanel.colWho}</th>
              <th className="px-4 pb-3 pt-4">
                {t.merchantAgentsPanel.colStatus}
              </th>
              <th className="px-4 pb-3 pt-4">
                {t.merchantAgentsPanel.colReputation}
              </th>
              <th className="px-4 pb-3 pt-4">
                {t.merchantAgentsPanel.colActivity}
              </th>
              {identityView && (
                <>
                  <th className="px-4 pb-3 pt-4">
                    {t.merchantAgentsIdentity.colCredential}
                  </th>
                  <th className="px-4 pb-3 pt-4">
                    {t.merchantAgentsIdentity.colSignature}
                  </th>
                  <th className="px-4 pb-3 pt-4">
                    {t.merchantAgentsIdentity.colDeclared}
                  </th>
                  <th className="px-4 pb-3 pt-4">
                    {t.merchantAgentsIdentity.colBlocked}
                  </th>
                </>
              )}
              <th className="px-4 pb-3 pt-4">
                {t.merchantAgentsPanel.colActions}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading &&
              Array.from({ length: 4 }).map((_, i) => (
                <RowSkeleton key={i} cols={cols} />
              ))}
            {!isLoading &&
              agents.map((agent) => (
                <AgentRow
                  key={agent.id}
                  agent={agent}
                  isPending={pendingAgentIds.has(agent.agentId)}
                  onRevoke={() => revokeMutation.mutate(agent.agentId)}
                  onProbation={() => probationMutation.mutate(agent.agentId)}
                  onAllow={() => allowMutation.mutate(agent.agentId)}
                  identityView={identityView}
                  t={t}
                />
              ))}
            {!isLoading && agents.length === 0 && !isError && (
              <tr>
                <td
                  colSpan={cols}
                  className="px-4 py-8 text-center text-sm text-gray-500"
                >
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-3xl">🤖</span>
                    <span className="font-medium text-gray-700">
                      {t.merchantAgentsPanel.emptyTitle}
                    </span>
                    <span>{t.merchantAgentsPanel.emptyDesc}</span>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {identityView && (
        <section
          className="mt-6 rounded-lg border border-gray-200 bg-white p-5 shadow-sm"
          aria-labelledby="agents-limits-title"
        >
          <h3
            id="agents-limits-title"
            className="mb-3 text-sm font-semibold text-gray-900"
          >
            {t.merchantAgentsIdentity.limitsTitle}
          </h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>{t.merchantAgentsIdentity.blockedBasis}</li>
            <li>{t.merchantAgentsIdentity.limitIdentity}</li>
            <li className="flex items-center gap-2">
              <span className="font-medium text-gray-500">
                {t.merchantAgentsIdentity.onlyAllowedLabel}
              </span>
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
                {t.merchantAgentsIdentity.comingSoon}
              </span>
            </li>
            <li>{t.merchantAgentsIdentity.limitGuests}</li>
            <li>{t.merchantAgentsIdentity.limitRails}</li>
          </ul>
        </section>
      )}

      <GuestCheckoutSection />

      {/* Guía de reputación */}
      <div className="mt-6 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold text-gray-900">
          {t.merchantAgentsPanel.guideTitle}
        </h3>
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <span className="text-lg">🟢</span>
            <div className="text-sm">
              <strong>{t.merchantAgentsPanel.guide80}</strong>{" "}
              <span className="text-gray-600">
                {t.merchantAgentsPanel.guide80Desc}
              </span>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="text-lg">🟡</span>
            <div className="text-sm">
              <strong>{t.merchantAgentsPanel.guide50}</strong>{" "}
              <span className="text-gray-600">
                {t.merchantAgentsPanel.guide50Desc}
              </span>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="text-lg">🔴</span>
            <div className="text-sm">
              <strong>{t.merchantAgentsPanel.guide0}</strong>{" "}
              <span className="text-gray-600">
                {t.merchantAgentsPanel.guide0Desc}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MerchantAgentsPanel;
