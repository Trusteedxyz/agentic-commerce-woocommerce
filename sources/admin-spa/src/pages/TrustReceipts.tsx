/**
 * Trust Center — Resumen (tab "overview").
 *
 * Muestra score 4-dim + checklist de mejora + buenas prácticas + FAQ.
 * Backend: GET /v1/embed/trust/overview.
 */
import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  TrustOverviewSchema,
  KeysStatusSchema,
} from "@agenticmcpstores/merchant-contracts";
import { ApiClientError } from "@agenticmcpstores/merchant-contracts";
import { z } from "zod";
import { apiClient } from "../lib/apiClient.js";
import { useT, useLocale } from "../lib/i18n.js";
import { formatUtcDateTime } from "../lib/dateFormat.js";
import { safeHref } from "../lib/safe-href.js";
import { DimensionRow } from "../components/trust/DimensionRow.js";
import { TrustScoreEvidence } from "../components/trust/TrustScoreEvidence.js";
import {
  ImprovementChecklist,
  type ChecklistItem,
  type ItemState,
} from "../components/trust/ImprovementChecklist.js";

type KeysStatus = z.infer<typeof KeysStatusSchema>;

// Response of POST /v1/embed/trust/keys/activate (201 created / 200 idempotent).
const ActivateKeyResponseSchema = z.object({
  activated: z.boolean(),
  kid: z.string(),
});

// ── Helpers ───────────────────────────────────────────────────────────────────

const levelInfo = (
  score: number | null,
  t: ReturnType<typeof useT>
): { emoji: string; color: string; bg: string; label: string } => {
  if (score === null || score === undefined)
    return {
      emoji: "⏳",
      color: "#8c9196",
      bg: "#f6f6f7",
      label: t.trustReceipts.scoreComputing,
    };
  if (score >= 80)
    return {
      emoji: "🌟",
      color: "#1a7f4f",
      bg: "#e3f5ec",
      label: t.trustReceipts.scoreExcellent,
    };
  if (score >= 50)
    return {
      emoji: "👍",
      color: "#b27400",
      bg: "#fff8ec",
      label: t.trustReceipts.scoreImprovable,
    };
  return {
    emoji: "⚠️",
    color: "#c0392b",
    bg: "#fff0ee",
    label: t.trustReceipts.scoreNeedsAttention,
  };
};

// ── Vista principal ───────────────────────────────────────────────────────────

const TrustReceipts = (): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const numberLocale = locale === "es" ? "es-ES" : "en-GB";

  const CONFIDENCE_BADGE: Record<
    string,
    { label: string; color: string; bg: string; border: string }
  > = {
    insufficient_data: {
      label: t.trustReceipts.confidenceInsufficient,
      color: "#8c9196",
      bg: "#f6f6f7",
      border: "#d5d8dc",
    },
    cold_start: {
      label: t.trustReceipts.confidenceColdStart,
      color: "#8c9196",
      bg: "#f6f6f7",
      border: "#d5d8dc",
    },
    human_established: {
      label: t.trustReceipts.confidenceHumanEstablished,
      color: "#b27400",
      bg: "#fff8ec",
      border: "#ffc453",
    },
    agent_verified_thin: {
      label: t.trustReceipts.confidenceAgentThin,
      color: "#1a7f4f",
      bg: "#e3f5ec",
      border: "#95c9a8",
    },
    agent_verified: {
      label: t.trustReceipts.confidenceAgentVerified,
      color: "#1a7f4f",
      bg: "#e3f5ec",
      border: "#95c9a8",
    },
  };

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["trust-overview"],
    queryFn: () =>
      apiClient.get("/v1/embed/trust/overview", TrustOverviewSchema),
  });

  // Activate the trust seal (signing key) — real action, was navigation-only.
  const qc = useQueryClient();
  const activateMutation = useMutation({
    mutationFn: () =>
      apiClient.post(
        "/v1/embed/trust/keys/activate",
        {},
        ActivateKeyResponseSchema
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["trust-keys-inicio"] });
      void qc.invalidateQueries({ queryKey: ["trust-overview"] });
    },
  });

  // Separate keys query for the "Protección" section
  const { data: keysData } = useQuery<KeysStatus | null>({
    queryKey: ["trust-keys-inicio"],
    queryFn: async (): Promise<KeysStatus | null> => {
      try {
        return (await apiClient.get(
          "/v1/embed/trust/keys",
          KeysStatusSchema
        )) as KeysStatus;
      } catch (e) {
        if (e instanceof ApiClientError && e.status === 404) return null;
        throw e;
      }
    },
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg bg-gray-100" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6">
        <div
          className="rounded border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-800"
          role="alert"
        >
          {t.trustReceipts.errorLoadingData}{" "}
          {error instanceof Error ? error.message : t.common.errorUnknown}
        </div>
      </div>
    );
  }

  if (!data)
    return (
      <div className="p-6 text-sm text-gray-500">{t.trustReceipts.noData}</div>
    );

  const { score, complianceSummary } = data;

  const hasBreakdown = score.status === "ready" || score.status === "stale";
  const scoreValue = hasBreakdown ? score.score : null;
  // Hora real del cálculo del score; `data.computedAt` es la de la consulta.
  const scoreComputedAt = hasBreakdown ? score.computedAt : null;
  const confidenceLevel = hasBreakdown ? score.confidenceLevel : "cold_start";
  const evidenceProfile = hasBreakdown
    ? score.evidenceProfile
    : {
        humanOrders: 0,
        agentOrders: 0,
        storeAgeDays: 0,
        agenticEvidenceStatus: "not_applicable" as const,
      };
  // `scoreCap` is null in the engine's `insufficient_data` state (there is no
  // tier, hence no cap). The API has always sent null there; the contract just
  // did not admit it, so this rendered "Cap: null/100" with the cap marker at
  // `left: null%`. 100 = "no cap to draw", which is what the UI already means by
  // it (the marker and the cap label are both hidden at 100).
  const scoreCap = (hasBreakdown ? score.scoreCap : null) ?? 100;
  const nextMilestone = hasBreakdown ? score.nextMilestone : null;
  const breakdown = hasBreakdown ? score.breakdown : {};

  const lv = levelInfo(scoreValue, t);
  const badge =
    CONFIDENCE_BADGE[confidenceLevel] ?? CONFIDENCE_BADGE.cold_start;

  // Checklist
  const recs =
    (breakdown as Record<string, { recommendations?: string[] }>)
      .agenticReadiness?.recommendations ?? [];
  // The API emits stable `rec.<key>` identifiers (not localized prose), so the
  // checklist must match those keys. The previous Spanish substring matching
  // silently broke after the key migration — e.g. a store with no signing key
  // still showed "Security seal active" because `rec.activate_security_key`
  // never contained the word "sello".
  const needsSello = recs.includes("rec.activate_security_key");
  // Devoluciones y envío tienen TRES estados, leídos de `policies` (lectura en
  // vivo de la tienda): declarada / falta / no comprobada. Sin `policies` o con
  // lectura fallida no se pinta ni ✅ ni ❌ (las recs sólo avisan de «falta»).
  const policyState = (
    status: "declared" | "missing" | "unverified" | undefined
  ): ItemState =>
    status === "declared"
      ? "done"
      : status === "missing"
        ? "pending"
        : "unknown";
  const returnsState = policyState(data.policies?.returns.status);
  const shippingState = policyState(data.policies?.shipping.status);
  // Compliance is bound to the REAL aggregator state (GDPR/eIDAS/PCI/Schema.org)
  // exposed by `complianceSummary`. The item is "done" only when the overall
  // status is `ok` AND there are no pending actions — previously it was
  // hardcoded `false`, so it always rendered ✅ and inflated the X/5 count.
  const needsCompliance =
    complianceSummary.overallStatus !== "ok" ||
    complianceSummary.pendingActionsCount > 0;
  // No dedicated readiness rec key or measured signal exists for catalogue
  // completeness in trust-score v4.1. Rather than render it as an always-done
  // ✅ (which inflated the count), the catalogue item is omitted from the
  // "Right now" checklist until a real signal is available.

  const nowItems: ChecklistItem[] = [
    {
      id: "sello",
      label: t.trustReceipts.checklistSello,
      detail: t.trustReceipts.checklistSelloDetail,
      state: (needsSello ? "pending" : "done") as ItemState,
      action: {
        label: t.trustReceipts.goToKeys,
        onClick: () => activateMutation.mutate(),
      },
    },
    {
      id: "compliance",
      label: t.trustReceipts.checklistCompliance,
      detail: t.trustReceipts.checklistComplianceDetail,
      state: (needsCompliance ? "pending" : "done") as ItemState,
      action: {
        label: t.trustReceipts.checklistComplianceAction,
        href: "admin.php?page=wc-settings&tab=checkout",
      },
    },
    {
      id: "devoluciones",
      label: t.trustReceipts.checklistDevoluciones,
      detail: t.trustReceipts.checklistDevolucionesDetail,
      state: returnsState,
      action: {
        label: t.trustReceipts.checklistDevolucionesAction,
        href: "admin.php?page=wc-settings&tab=account",
      },
    },
    {
      id: "envio",
      label: t.trustReceipts.checklistEnvio,
      detail: t.trustReceipts.checklistEnvioDetail,
      state: shippingState,
      action: {
        label: t.trustReceipts.checklistEnvioAction,
        href: "admin.php?page=wc-settings&tab=shipping",
      },
    },
  ];

  return (
    <div className="p-6 max-w-4xl space-y-6">
      {/* ── Panel de confianza ── */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-gray-900">
            {t.trustReceipts.panelTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          {/* Círculo de score */}
          <div
            className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full"
            style={{
              border: `5px solid ${lv.color}`,
              background: lv.bg,
            }}
          >
            <span
              className="text-3xl font-extrabold leading-none"
              style={{ color: lv.color }}
            >
              {scoreValue ?? "—"}
            </span>
            {scoreValue != null && (
              <span
                className="text-xs font-semibold"
                style={{ color: lv.color }}
              >
                / 100
              </span>
            )}
          </div>

          {/* Estado + badge */}
          <div className="flex-1 min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="text-xl">{lv.emoji}</span>
              <span className="text-lg font-bold" style={{ color: lv.color }}>
                {lv.label}
              </span>
              <span
                className="rounded-full px-3 py-0.5 text-xs font-bold"
                style={{
                  background: badge.bg,
                  color: badge.color,
                  border: `1px solid ${badge.border}`,
                }}
              >
                {badge.label}
              </span>
            </div>
            <p className="text-sm text-gray-500">
              {confidenceLevel === "cold_start"
                ? t.trustReceipts.coldStartDesc
                : confidenceLevel === "human_established"
                  ? t.trustReceipts.humanEstablishedDesc
                  : (scoreValue ?? 0) >= 90
                    ? t.trustReceipts.scoreHighDesc
                    : (scoreValue ?? 0) >= 70
                      ? t.trustReceipts.scoreMidDesc
                      : t.trustReceipts.scoreLowDesc}
            </p>
            {scoreComputedAt !== null && (
              <p className="mt-1 text-xs text-gray-400">
                {t.trustReceipts.computedAt.replace(
                  "{{date}}",
                  formatUtcDateTime(scoreComputedAt, locale, {
                    dateStyle: "long",
                    timeStyle: "short",
                  })
                )}
              </p>
            )}
          </div>

          {/* Acciones pendientes */}
          {complianceSummary.pendingActionsCount > 0 && (
            <div className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-5 py-3 text-center">
              <div className="text-2xl font-extrabold text-red-700">
                {complianceSummary.pendingActionsCount}
              </div>
              <div className="text-xs font-semibold text-red-700">
                {complianceSummary.pendingActionsCount === 1
                  ? t.trustReceipts.pendingActionsOne
                  : t.trustReceipts.pendingActionsMany}
              </div>
            </div>
          )}
        </div>

        {/* Barra de progreso */}
        <div className="mt-4">
          <div
            className="relative h-3 rounded-full"
            style={{
              background:
                "linear-gradient(to right, #fac9c3 0%, #ffd79d 40%, #95c9a8 70%, #1a7f4f 100%)",
            }}
          >
            <div
              className="absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full border-2 bg-white shadow"
              style={{
                left: `calc(${Math.min(scoreValue ?? 0, 99)}% - 10px)`,
                borderColor: lv.color,
              }}
            />
            {scoreCap < 100 && (
              <div
                className="absolute top-0 bottom-0 w-0.5 rounded bg-gray-400"
                style={{ left: `${scoreCap}%` }}
                title={t.trustReceipts.scoreCurrent.replace(
                  "{{cap}}",
                  String(scoreCap)
                )}
              />
            )}
          </div>
          <div className="mt-1 flex justify-between text-xs text-gray-400">
            <span>{t.trustReceipts.scoreLow}</span>
            <span>{t.trustReceipts.scoreMid}</span>
            {scoreCap < 100 ? (
              <span style={{ color: badge.color }}>
                {t.trustReceipts.scoreCap.replace("{{cap}}", String(scoreCap))}
              </span>
            ) : (
              <span>{t.trustReceipts.scoreHigh}</span>
            )}
          </div>
        </div>

        {/* Enlace informativo sobre la metodología de puntuación */}
        <div
          className="mt-4"
          style={{
            background: "#f0f9ff",
            border: "1px solid #bae6fd",
            borderRadius: "8px",
            padding: "10px 14px",
            fontSize: "13px",
            color: "#0369a1",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <span style={{ fontSize: "16px" }}>ℹ️</span>
          <a
            href={safeHref(
              `https://trusteed.xyz/${locale}/for-merchants/trusted-score`
            )}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#0369a1", textDecoration: "none" }}
          >
            {t.trustReceipts.scoringMethodLink} →
          </a>
        </div>

        {/* Próximo hito */}
        {nextMilestone && (
          <div
            className="mt-4 flex items-center gap-2 rounded-lg px-4 py-3 text-sm"
            style={{
              background: badge.bg,
              border: `1px solid ${badge.border}`,
              color: badge.color,
            }}
          >
            <span>
              {t.trustReceipts.milestoneText[
                nextMilestone.replace(/^milestone\./, "")
              ] ?? nextMilestone}
            </span>
          </div>
        )}

        {/* Evidencia */}
        {(evidenceProfile.storeAgeDays > 0 ||
          evidenceProfile.humanOrders > 0 ||
          evidenceProfile.agentOrders > 0) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {evidenceProfile.storeAgeDays > 0 && (
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-600">
                {t.trustReceipts.storeAgeLine}{" "}
                <strong className="text-gray-900">
                  {evidenceProfile.storeAgeDays >= 365
                    ? `${Math.floor(evidenceProfile.storeAgeDays / 365)} ${Math.floor(evidenceProfile.storeAgeDays / 365) !== 1 ? t.trustReceipts.storeYears : t.trustReceipts.storeYear}`
                    : `${evidenceProfile.storeAgeDays} ${t.trustReceipts.storeDays}`}
                </strong>{" "}
                {t.trustReceipts.storeActive}
              </div>
            )}
            {evidenceProfile.humanOrders > 0 && (
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-600">
                <strong className="text-gray-900">
                  {evidenceProfile.humanOrders.toLocaleString(numberLocale)}{" "}
                  {evidenceProfile.humanOrders !== 1
                    ? t.trustReceipts.humanOrders + "s"
                    : t.trustReceipts.humanOrders}
                </strong>{" "}
                {t.trustReceipts.humanOrdersOf}
              </div>
            )}
            {evidenceProfile.agentOrders > 0 && (
              <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700">
                <strong>
                  {evidenceProfile.agentOrders.toLocaleString(numberLocale)}{" "}
                  {evidenceProfile.agentOrders !== 1
                    ? t.trustReceipts.agentSalePlural
                    : t.trustReceipts.agentSale}
                </strong>{" "}
                {t.trustReceipts.agentSalesOf}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Desglose por área ── */}
      {hasBreakdown && Object.keys(breakdown).length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-gray-900">
            {t.trustReceipts.breakdownTitle}
          </h2>
          {confidenceLevel === "cold_start" && (
            <div className="mb-4 rounded border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
              {t.trustReceipts.coldStartNotice}
            </div>
          )}
          {Object.entries(breakdown).map(([name, dim]) => (
            <DimensionRow
              key={name}
              name={name}
              dim={dim as Parameters<typeof DimensionRow>[0]["dim"]}
              confidenceLevel={confidenceLevel}
              t={t}
            />
          ))}
          {/* bajo demanda; apagada = 404, el botón abre y la
              tarjeta dice "todavía no disponible" en vez de callar. */}
          <TrustScoreEvidence />
        </div>
      )}

      {/* ── Checklist de mejora ── */}
      <ImprovementChecklist
        t={t}
        items={nowItems}
        reliabilitySignals={data.reliabilitySignals}
        activate={{
          isPending: activateMutation.isPending,
          error: activateMutation.isError
            ? activateMutation.error instanceof Error
              ? activateMutation.error.message
              : t.common.errorUnknown
            : null,
        }}
      />

      {/* ── Buenas prácticas ── */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-gray-900">
          {t.trustReceipts.practicesTitle}
        </h2>
        <div className="space-y-3">
          {[
            {
              title: t.trustReceipts.practice1Title,
              body: t.trustReceipts.practice1Body,
            },
            {
              title: t.trustReceipts.practice2Title,
              body: t.trustReceipts.practice2Body,
            },
            {
              title: t.trustReceipts.practice3Title,
              body: t.trustReceipts.practice3Body,
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3"
            >
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-gray-600 leading-relaxed">
                  {item.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── FAQ ── */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-gray-900">
          {t.trustReceipts.faqTitle}
        </h2>
        <div className="space-y-3">
          {[
            { q: t.trustReceipts.faq1Q, a: t.trustReceipts.faq1A },
            { q: t.trustReceipts.faq2Q, a: t.trustReceipts.faq2A },
            { q: t.trustReceipts.faq3Q, a: t.trustReceipts.faq3A },
          ].map((item) => (
            <div
              key={item.q}
              className="rounded-lg border border-gray-200 bg-gray-50 p-4"
            >
              <p className="text-sm font-semibold text-gray-900">{item.q}</p>
              <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Seguridad (estado del sello) ── */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-base font-semibold text-gray-900">
          {t.trustReceipts.securityTitle}
        </h2>
        {keysData ? (
          <>
            <div className="flex items-center gap-3">
              <p className="text-sm text-gray-700">
                <strong>{t.trustReceipts.securityProtectionActive}</strong>{" "}
                {t.trustReceipts.securityActiveDesc}
              </p>
            </div>
            {keysData.daysSinceRotation !== null &&
              keysData.daysSinceRotation > 90 && (
                <div className="mt-3 rounded border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
                  {t.trustReceipts.securityRotationWarning.replace(
                    "{{days}}",
                    String(keysData.daysSinceRotation)
                  )}
                </div>
              )}
          </>
        ) : (
          <div>
            <div className="flex items-center gap-3">
              <p className="text-sm text-gray-600">
                {t.trustReceipts.securityNotActive}{" "}
                <button
                  onClick={() => activateMutation.mutate()}
                  disabled={activateMutation.isPending}
                  className="font-semibold text-blue-600 hover:underline disabled:opacity-60"
                >
                  {activateMutation.isPending
                    ? t.common.loading
                    : t.trustReceipts.securityActivate}
                </button>
              </p>
            </div>
            {activateMutation.isError && (
              <p className="mt-2 text-xs text-red-600" role="alert">
                {activateMutation.error instanceof Error
                  ? activateMutation.error.message
                  : t.common.errorUnknown}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TrustReceipts;
