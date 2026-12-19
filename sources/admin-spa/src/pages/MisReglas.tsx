import React, { useCallback, useMemo, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../lib/apiClient.js";
import { useT } from "../lib/i18n.js";
import {
  resolveRuleEvaluationState,
  MerchantRuleStatsSchema,
  type RuleStatRow,
} from "@agenticmcpstores/merchant-contracts";
import { TrustLadder } from "../components/escalera/TrustLadder.js";
import { RuleParamsEditor } from "../components/RuleParamsEditor.js";
import {
  RuleImpactNote,
  RuleImpactReadFailedNotice,
  RuleImpactResponseSchema,
  type RuleImpactResponse,
} from "../components/readiness/RuleImpactNote.js";
import {
  RuleOutcomeNote,
  RuleOutcomeGlobalNotice,
  RuleOutcomeResponseSchema,
  type RuleOutcomeResponse,
} from "../components/readiness/RuleOutcomeNote.js";
import {
  ReglaIntencionComprador,
  ReglaIntencionRequerida,
} from "../components/ReglaIntencionComprador.js";
import { ReglaPresenciaComprador } from "../components/ReglaPresenciaComprador.js";
import { safeHref } from "../lib/safe-href.js";
import {
  useRuleParamsMeta,
  getMetaByCode,
  checkEnforceableParamsFromState,
  type RuleParamsMetaState,
} from "../lib/useRuleParamsMeta.js";
import { paramLabels } from "../lib/ruleParams.js";

const CATEGORY_ICON: Record<string, string> = {
  identity: "🪪",
  behavior: "👁️",
  transaction: "💳",
  postsale: "📦",
  general: "⚙️",
};

// F1.8 — async Shopify Taxonomy lookup for `taxonomy-select` category params.
const TaxonomySearchResponseSchema = z.object({
  results: z.array(z.object({ id: z.string(), name: z.string() })),
});
async function searchTaxonomy(
  query: string
): Promise<Array<{ id: string; name: string }>> {
  const res = (await apiClient.get(
    `/v1/embed/merchant/taxonomy/search?q=${encodeURIComponent(query)}`,
    TaxonomySearchResponseSchema
  )) as z.infer<typeof TaxonomySearchResponseSchema>;
  return res.results;
}

// ── Schemas ───────────────────────────────────────────────────────────────────

const RuleSchema = z.object({
  id: z.string().optional(),
  storeId: z.string().optional(),
  ruleCode: z.string(),
  enabled: z.boolean(),
  params: z.record(z.unknown()).optional().nullable(),
  mode: z.string().optional(),
  // M6-C — la regla puede extenderse a las compras normales de personas.
  applyToHumanCheckout: z.boolean().optional().nullable(),
  humanCheckoutOptInAvailable: z.boolean().optional(),
  // solo en R070 y R071: «sin señal» o sin canal de passkey.
  buyerIntentNotice: z
    .enum(["ok", "no_signal", "no_passkey_channel"])
    .optional()
    .nullable(),
  // solo en R043: sin canal de passkey para pedir la confirmacion del comprador.
  buyerPresenceNotice: z
    .enum(["ok", "no_passkey_channel"])
    .optional()
    .nullable(),
});

const RulesResponseSchema = z.object({
  rules: z.array(RuleSchema),
  activeCount: z.number(),
});

const RuleMutationResponseSchema = z.object({
  rule: z.object({
    ruleCode: z.string(),
    enabled: z.boolean(),
    params: z.record(z.unknown()).optional().nullable(),
    applyToHumanCheckout: z.boolean().optional().nullable(),
  }),
});

// WooCommerce fully-operational subset (status `ok` in
// `apps/api/src/services/enforcement/rule-platform-availability.ts`).
// Rules with `partial`/`na` for woocommerce are hidden from this plugin until
// the missing helper/wiring lands. Source of truth: RULE_PLATFORM_AVAILABILITY.
const CANONICAL_RULE_CODES = [
  "R001.verified-agent-required",
  "R004.new-key-friction",
  "R005.revoked-agent-block",
  "R007.cross-merchant-abuse-signal",
  "R009.agent-verification-required",
  "R010.new-agent-probation",
  "R012.high-risk-category",
  "R014.delivery-risk-guard",
  "R015.price-change-guard",
  "R016.stock-confidence-guard",
  "R018.cart-composition-guard",
  "R021.first-purchase-with-merchant",
  "R022.payment-rail-restriction",
  "R023.refund-abuse-guard",
  "R024.dispute-history-guard",
  "R025.sensitive-delivery-address",
  "R026.subscription-autorenew-guard",
  "R027.gift-card-stored-value",
  "R028.b2b-po-guard",
  // QA 2026-06-06 — Agentic Starter Kit controls (WooCommerce=ok, verified
  // operational via e2e-candidate-rules-check). Grouped as in the Shopify app:
  // R032/R034/R035/R036/R038/R039/R048 → Transaction; R043 → Post-sale.
  "R035.max-order-value",
  "R036.max-line-item-value",
  "R038.max-items-per-order",
  "R039.max-quantity-per-sku",
  "R034.sku-blocklist",
  "R032.category-blocklist",
  "R048.no-digital-goods-for-agents",
  "R043.agent-checkout-approval-required",
];
const STUB_RULES = CANONICAL_RULE_CODES.map((ruleCode) => ({
  ruleCode,
  enabled: false,
}));

type Rule = z.infer<typeof RuleSchema>;

interface Toast {
  id: number;
  message: string;
  type: "success" | "error";
}

// ── Toggle component ──────────────────────────────────────────────────────────

const RuleToggle = ({
  rule,
  onHumanCheckoutChange,
  stat,
  onToggle,
  onSaveParams,
  onParamsRequired,
  isPending,
  t,
  metaState,
  statsLoaded,
  impact,
  outcome,
}: {
  rule: Rule & { optimisticEnabled?: boolean; optimisticHuman?: boolean };
  /** Cambia sólo «aplicar también a compradores humanos», con el estado actual. */
  onHumanCheckoutChange: (
    ruleCode: string,
    applyToHumanCheckout: boolean,
    enabled: boolean
  ) => void;
  stat: RuleStatRow | null;
  /** `true` sólo si la consulta de estadísticas terminó CON ÉXITO. */
  statsLoaded: boolean;
  /** `undefined` con la bandera apagada o mientras carga. */
  impact: RuleImpactResponse["data"] | undefined;
  /** `undefined` con la bandera apagada. */
  outcome: RuleOutcomeResponse["data"] | undefined;
  onToggle: (
    ruleCode: string,
    newEnabled: boolean,
    params: Record<string, unknown>
  ) => void;
  onSaveParams: (
    ruleCode: string,
    params: Record<string, unknown>,
    enabled: boolean
  ) => void;
  /** Called when enable is blocked because required params are missing. */
  onParamsRequired: (
    ruleTitle: string,
    requiredFields: readonly string[]
  ) => void;
  isPending: boolean;
  t: ReturnType<typeof useT>;
  metaState: RuleParamsMetaState;
}): React.ReactElement => {
  const paramMeta = getMetaByCode(metaState, rule.ruleCode);
  const requiredLabels = (names?: readonly string[]): string =>
    paramLabels(
      paramMeta,
      names ?? [],
      (t.misReglas as unknown as { params?: Record<string, string> }).params ??
        {}
    ).join(" / ");
  const savedParams = (rule.params ?? {}) as Record<string, unknown>;
  const [draftParams, setDraftParams] =
    useState<Record<string, unknown>>(savedParams);
  const [paramsError, setParamsError] = useState<string | null>(null);
  const paramsEditorRef = useRef<HTMLDivElement>(null);
  // Reset draft when server saved params change (after successful mutation).
  const savedParamsKey = JSON.stringify(savedParams);
  React.useEffect(() => {
    setDraftParams(savedParams);
    setParamsError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedParamsKey, rule.ruleCode]);

  const draftDirty = JSON.stringify(draftParams) !== savedParamsKey;
  const rulePrefix = rule.ruleCode.match(/^(R\d{3})/)?.[1] ?? null;
  const rulesMeta = t.misReglas.rulesMeta as Record<
    string,
    { category: string; title: string; description: string } | undefined
  >;
  const metaFromLocale = rulesMeta[rule.ruleCode];
  const meta = metaFromLocale
    ? {
        ...metaFromLocale,
        helpUrl: rulePrefix ? `${t.misReglas.helpBase}#${rulePrefix}` : "",
      }
    : {
        category: "other" as const,
        title: rule.ruleCode,
        description: "",
        helpUrl: rulePrefix ? `${t.misReglas.helpBase}#${rulePrefix}` : "",
      };
  const currentEnabled = rule.optimisticEnabled ?? rule.enabled;
  // con la comprobación apagada la regla se ve, pero no se
  // puede poner en «aplicar» ni cambiar su selector. Solo presentación: el valor
  // guardado no se toca y se puede seguir apagando una regla ya encendida.
  const intentNoSignal =
    (rulePrefix === "R070" || rulePrefix === "R071") &&
    rule.buyerIntentNotice === "no_signal";
  const humanOptIn = rule.humanCheckoutOptInAvailable === true;
  const humanChecked =
    rule.optimisticHuman ?? rule.applyToHumanCheckout === true;
  const blockedCount = stat?.blockedCount ?? 0;
  const failOpenCount = stat?.failOpenCount ?? 0;
  const evaluationState = resolveRuleEvaluationState({ statsLoaded, stat });

  return (
    <div
      className="flex items-start gap-4 border-b border-gray-100 py-4"
      style={{ opacity: isPending ? 0.6 : 1 }}
    >
      {/* Toggle switch */}
      <button
        type="button"
        role="switch"
        aria-checked={currentEnabled}
        disabled={isPending || (intentNoSignal && !currentEnabled)}
        onClick={() => {
          const next = !currentEnabled;
          // Enabling: enforce params requirement so we never silently degrade.
          if (next) {
            const check = checkEnforceableParamsFromState(
              metaState,
              rule.ruleCode,
              draftParams
            );
            if (!check.ok) {
              const errorMsg =
                ((t.misReglas as unknown as { paramsRequiredError?: string })
                  .paramsRequiredError ?? "Required parameter missing:") +
                " " +
                requiredLabels(check.requiredAnyOf);
              setParamsError(errorMsg);
              // Notify parent so a toast is shown (the inline error is below
              // the fold for most rules; without a toast the click feels inert).
              onParamsRequired(meta.title, [
                requiredLabels(check.requiredAnyOf),
              ]);
              // Scroll the params editor into view so the user sees it.
              paramsEditorRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "nearest",
              });
              return;
            }
          }
          setParamsError(null);
          onToggle(rule.ruleCode, next, draftParams);
        }}
        className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full border-none transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed"
        style={{ background: currentEnabled ? "#1a7f4f" : "#d1d5db" }}
        aria-label={
          currentEnabled
            ? t.misReglas.toggleAriaActive
            : t.misReglas.toggleAriaInactive
        }
      >
        <span
          className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all"
          style={{ left: currentEnabled ? "22px" : "2px" }}
        />
      </button>

      <div className="flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-gray-900">
            {meta.title}
          </span>
          {currentEnabled ? (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
              {t.misReglas.ruleActive}
            </span>
          ) : (
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
              {t.misReglas.ruleInactive}
            </span>
          )}
          {blockedCount > 0 && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
              {t.misReglas.blockedLast7d.replace(
                "{{count}}",
                String(blockedCount)
              )}
            </span>
          )}
          {failOpenCount > 0 && blockedCount === 0 && (
            <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-700">
              {t.misReglas.failOpenLast7d.replace(
                "{{count}}",
                String(failOpenCount)
              )}
            </span>
          )}
          {/* Tercer estado: distingue "evaluada y sin bloqueos" de "nunca
              evaluada" y de "no lo sabemos". Sólo en reglas activas — en una
              apagada la insignia "inactiva" ya lo explica. */}
          {currentEnabled && evaluationState.kind === "not_evaluated" && (
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
              {t.misReglas.noEvaluationsLast7d}
            </span>
          )}
          {/* En observe la regla SÍ actuó: decir «0 bloqueos» sería cierto y
              engañoso a la vez. Esta cifra es la que responde «¿qué pasaría si
              la activo?», así que gana a la insignia verde.
              I2 — si ya hay una fila de E7a (más precisa: distingue pausa de
              bloqueo y excluye diagnósticos) para esta regla, esta insignia
              se oculta: las dos contaban cosas ligeramente distintas con
              palabras distintas («bloqueado» aquí, «pausa»/«bloqueo» en
              E7a) para la misma regla. */}
          {currentEnabled &&
            evaluationState.kind === "evaluated" &&
            evaluationState.observed > 0 &&
            !(
              impact?.status === "ok" &&
              impact.rules.some((r) => r.ruleCode === rule.ruleCode)
            ) && (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                {t.misReglas.wouldHaveBlockedLast7d.replace(
                  "{{count}}",
                  String(evaluationState.observed)
                )}
              </span>
            )}
          {currentEnabled &&
            evaluationState.kind === "evaluated" &&
            evaluationState.pendingConfirmation > 0 && (
              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
                {t.misReglas.pendingConfirmationLast7d.replace(
                  "{{count}}",
                  String(evaluationState.pendingConfirmation)
                )}
              </span>
            )}
          {currentEnabled &&
            evaluationState.kind === "evaluated" &&
            evaluationState.blocked === 0 &&
            evaluationState.observed === 0 &&
            evaluationState.pendingConfirmation === 0 && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                {t.misReglas.evaluatedNoBlocksLast7d.replace(
                  "{{count}}",
                  String(evaluationState.evaluations)
                )}
              </span>
            )}
          {currentEnabled && evaluationState.kind === "not_measured" && (
            <span className="rounded-full bg-gray-50 px-2 py-0.5 text-xs font-medium text-gray-400">
              {t.misReglas.evaluationsNotMeasured}
            </span>
          )}
        </div>
        <p className="text-sm text-gray-500">{meta.description}</p>
        {rulePrefix === "R070" && (
          <ReglaIntencionRequerida
            notice={rule.buyerIntentNotice}
            mode={rule.mode}
            partial={metaState.partialPrefixes.includes("R070")}
          />
        )}
        {rulePrefix === "R071" && (
          <ReglaIntencionComprador
            notice={rule.buyerIntentNotice}
            mode={rule.mode}
            partial={metaState.partialPrefixes.includes("R071")}
          />
        )}
        {rulePrefix === "R043" && (
          <ReglaPresenciaComprador notice={rule.buyerPresenceNotice} />
        )}
        {rulePrefix === "R030" && (
          <p className="mt-1 text-sm font-medium text-amber-700">
            {t.misReglas.humanCheckoutAlwaysNotice}
          </p>
        )}
        {/* solo se pintan si hay respuesta (bandera
            encendida) y hay algo que decir para ESTA regla. */}
        <RuleImpactNote
          c={t.misReglas.impact}
          response={impact}
          ruleCode={rule.ruleCode}
        />
        <RuleOutcomeNote
          c={t.misReglas.outcome}
          response={outcome}
          ruleCode={rule.ruleCode}
        />
        {humanOptIn && (
          <div className="mt-2">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={humanChecked}
                disabled={isPending}
                onChange={(e) =>
                  onHumanCheckoutChange(
                    rule.ruleCode,
                    e.target.checked,
                    currentEnabled
                  )
                }
              />
              {t.misReglas.humanCheckoutOptionLabel}
            </label>
            {humanChecked && (
              <p className="mt-1 text-sm font-medium text-amber-700">
                {t.misReglas.humanCheckoutActiveNotice}
              </p>
            )}
          </div>
        )}
        {meta.helpUrl && (
          <a
            href={safeHref(meta.helpUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-block text-xs text-blue-600 hover:text-blue-800 underline"
          >
            {t.misReglas.helpLinkLabel}
          </a>
        )}
        {paramMeta && paramMeta.fields.length > 0 ? (
          <>
            <div ref={paramsEditorRef}>
              <RuleParamsEditor
                ruleCode={rule.ruleCode}
                value={draftParams}
                onChange={(next) => {
                  setDraftParams(next);
                  setParamsError(null);
                }}
                disabled={isPending || intentNoSignal}
                error={paramsError}
                meta={paramMeta}
                searchTaxonomy={searchTaxonomy}
              />
            </div>
            {draftDirty ? (
              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="button button-primary"
                  disabled={isPending}
                  onClick={() => {
                    if (currentEnabled) {
                      const check = checkEnforceableParamsFromState(
                        metaState,
                        rule.ruleCode,
                        draftParams
                      );
                      if (!check.ok) {
                        setParamsError(
                          ((
                            t.misReglas as unknown as {
                              paramsRequiredError?: string;
                            }
                          ).paramsRequiredError ??
                            "Required parameter missing:") +
                            " " +
                            requiredLabels(check.requiredAnyOf)
                        );
                        return;
                      }
                    }
                    setParamsError(null);
                    onSaveParams(rule.ruleCode, draftParams, currentEnabled);
                  }}
                >
                  {(t.misReglas as unknown as { paramsSaveBtn?: string })
                    .paramsSaveBtn ?? "Save parameters"}
                </button>
                <button
                  type="button"
                  className="button"
                  style={{ marginLeft: 8 }}
                  disabled={isPending}
                  onClick={() => {
                    setDraftParams(savedParams);
                    setParamsError(null);
                  }}
                >
                  {(t.misReglas as unknown as { paramsResetBtn?: string })
                    .paramsResetBtn ?? "Reset"}
                </button>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
};

// ── Página principal ──────────────────────────────────────────────────────────

/**
 * `true` sólo si la consulta falló por algo que NO
 * es el 404 de "la ruta no existe porque la bandera está apagada". Un 5xx,
 * un timeout o un fallo de esquema sí deben decirse; el 404 no debe decir
 * nada (es el comportamiento esperado con la bandera apagada).
 */
function isOtherThanNotFound(query: {
  readonly isError: boolean;
  readonly error: unknown;
}): boolean {
  if (!query.isError) return false;
  const status = (query.error as { status?: unknown } | null)?.status;
  return status !== 404;
}

/** Mensaje del 409 `verified_identity_unavailable` según su `reason`; `undefined` si no se reconoce. */
function identityUnavailableMessage(
  reason: unknown,
  m: {
    verifiedIdentityPluginOutdated: string;
    verifiedIdentityPlatformUnsupported: string;
    verifiedIdentityCheckUnavailable: string;
  }
): string | undefined {
  switch (reason) {
    case "plugin_outdated":
      return m.verifiedIdentityPluginOutdated;
    case "platform_unsupported":
      return m.verifiedIdentityPlatformUnsupported;
    case "check_unavailable":
      return m.verifiedIdentityCheckUnavailable;
    default:
      return undefined;
  }
}

const MisReglas = (): React.ReactElement => {
  const t = useT();
  const qc = useQueryClient();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const [pendingRules, setPendingRules] = useState<Set<string>>(new Set());
  const [optimistic, setOptimistic] = useState<Record<string, boolean>>({});
  const [optimisticHuman, setOptimisticHuman] = useState<
    Record<string, boolean>
  >({});

  // Live rule param metadata (with static fallback). Drives both the editor
  // schema and the visible rule list (filtered to canonical codes the platform
  // can actually enforce server-side).
  const metaState = useRuleParamsMeta();
  const allowedPrefixes = useMemo(
    () => new Set(metaState.ruleCodes),
    [metaState.ruleCodes]
  );

  const addToast = useCallback((message: string, type: "success" | "error") => {
    const id = ++nextId.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(
      () => setToasts((prev) => prev.filter((t) => t.id !== id)),
      5000
    );
  }, []);

  const rulesQuery = useQuery({
    queryKey: ["merchant-rules"],
    queryFn: () =>
      apiClient.get("/v1/embed/merchant/rules", RulesResponseSchema) as Promise<
        z.infer<typeof RulesResponseSchema>
      >,
  });

  // La API sirve `{ window, rules }` (apps/api embed-merchant-stats.routes.ts) y
  // el contrato es `MerchantRuleStatsSchema`. Este fichero tenía un schema propio
  // con `{ stats }` que nunca coincidía: el parse fallaba, la consulta quedaba en
  // error y la insignia de actividad pintaba «Actividad no medida» en cada regla.
  const statsQuery = useQuery({
    queryKey: ["merchant-stats-7d"],
    queryFn: () =>
      apiClient.get(
        "/v1/embed/merchant/stats?window=7",
        MerchantRuleStatsSchema
      ) as Promise<z.infer<typeof MerchantRuleStatsSchema>>,
  });

  // rutas nuevas tras sus propias banderas. Con la
  // bandera apagada el GET da 404: `retry:false` evita reintentos ruidosos
  // y el error se queda como "sin datos" (undefined), nunca como toast.
  const impactQuery = useQuery({
    queryKey: ["readiness-rule-impact"],
    queryFn: () =>
      apiClient.get(
        "/v1/embed/merchant/readiness/rule-impact?windowDays=7",
        RuleImpactResponseSchema
      ) as Promise<RuleImpactResponse>,
    retry: false,
  });
  const outcomeQuery = useQuery({
    queryKey: ["readiness-rule-outcome"],
    queryFn: () =>
      apiClient.get(
        "/v1/embed/merchant/readiness/rule-outcome?windowDays=7",
        RuleOutcomeResponseSchema
      ) as Promise<RuleOutcomeResponse>,
    retry: false,
  });
  const impactData = impactQuery.data?.data;
  const outcomeData = outcomeQuery.data?.data;
  // C4 — un 404 es la bandera apagada (silencio correcto); cualquier OTRO
  // fallo (5xx, timeout, respuesta que no pasa el esquema) es una avería
  // real y se dice, no se confunde con "la ruta no existe".
  const impactOtherError = isOtherThanNotFound(impactQuery);
  const outcomeOtherError = isOtherThanNotFound(outcomeQuery);

  const toggleMutation = useMutation({
    mutationFn: ({
      ruleCode,
      enabled,
      params,
      applyToHumanCheckout,
    }: {
      ruleCode: string;
      enabled: boolean;
      params?: Record<string, unknown>;
      applyToHumanCheckout?: boolean;
    }) =>
      apiClient.put(
        `/v1/embed/merchant/rules/${encodeURIComponent(ruleCode)}`,
        {
          enabled,
          ...(params !== undefined ? { params } : {}),
          ...(applyToHumanCheckout !== undefined
            ? { applyToHumanCheckout }
            : {}),
        },
        RuleMutationResponseSchema
      ) as Promise<z.infer<typeof RuleMutationResponseSchema>>,
    onMutate: ({ ruleCode, enabled, applyToHumanCheckout }) => {
      setPendingRules((prev) => new Set([...prev, ruleCode]));
      setOptimistic((prev) => ({ ...prev, [ruleCode]: enabled }));
      if (applyToHumanCheckout !== undefined) {
        setOptimisticHuman((prev) => ({
          ...prev,
          [ruleCode]: applyToHumanCheckout,
        }));
      }
    },
    onSuccess: (data, { ruleCode }) => {
      addToast(
        data.rule.enabled
          ? t.misReglas.ruleActivatedMsg
          : t.misReglas.ruleDeactivatedMsg,
        "success"
      );
      setOptimistic((prev) => ({ ...prev, [ruleCode]: data.rule.enabled }));
      setOptimisticHuman((prev) => {
        const next = { ...prev };
        if (typeof data.rule.applyToHumanCheckout === "boolean") {
          next[ruleCode] = data.rule.applyToHumanCheckout;
        } else {
          delete next[ruleCode];
        }
        return next;
      });
      void qc.invalidateQueries({ queryKey: ["merchant-rules"] });
    },
    onError: (err, { ruleCode, applyToHumanCheckout }) => {
      // M3: el servidor rechaza un tope de R030 en ENFORCE sin moneda
      // resoluble y lo dice en `details.requiredAnyOf`; el mensaje genérico no
      // le diría al comerciante qué falta.
      const required = (
        err as { body?: { details?: { requiredAnyOf?: unknown } } }
      ).body?.details?.requiredAnyOf;
      const needsCurrency =
        Array.isArray(required) && required.includes("maxAmountCurrency");
      // Decisión 58: R066/R067 en ENFORCE fuera del canario de tres cubos —
      // reintentar no lo arregla, así que se dice qué falta.
      const outsideCanary =
        (err as { body?: { details?: { reason?: unknown } } }).body?.details
          ?.reason === "enforce_outside_canary";
      // Veto A de R001: el guardado se rechaza con 409 cuando la instalación
      // no puede reenviar el nivel de identidad; `reason` dice por qué.
      const identityBody = (
        err as { body?: { error?: unknown; reason?: unknown } }
      ).body;
      const identityMessage =
        identityBody?.error === "verified_identity_unavailable"
          ? identityUnavailableMessage(identityBody.reason, t.misReglas)
          : undefined;
      // M6-C: al cambiar la opción de compradores humanos el servidor puede
      // rechazar (p. ej. la regla no se puede activar en esta tienda); se
      // muestra su motivo tal cual, sin sustituirlo por un mensaje genérico.
      const serverError =
        applyToHumanCheckout !== undefined
          ? (err as { body?: { error?: unknown } }).body?.error
          : undefined;
      addToast(
        needsCurrency
          ? t.misReglas.paramsCurrencyRequired
          : outsideCanary
            ? t.misReglas.ruleOutsideCanary
            : (identityMessage ??
              (typeof serverError === "string" && serverError.length > 0
                ? serverError
                : t.misReglas.ruleChangeError)),
        "error"
      );
      setOptimisticHuman((prev) => {
        const next = { ...prev };
        delete next[ruleCode];
        return next;
      });
      setOptimistic((prev) => {
        const next = { ...prev };
        delete next[ruleCode];
        return next;
      });
    },
    onSettled: (_d, _e, { ruleCode }) => {
      setPendingRules((prev) => {
        const next = new Set(prev);
        next.delete(ruleCode);
        return next;
      });
    },
  });

  const rawRules =
    rulesQuery.data?.rules ?? (rulesQuery.isError ? STUB_RULES : []);
  // Hide any rule whose canonical short prefix isn't reported as enforceable
  // by the live meta endpoint for the current platform. Falls back to the
  // hardcoded `CANONICAL_RULE_CODES` set when meta is in `fallback` mode.
  // An ACTIVE rule is always shown (even if its prefix is `partial` on this
  // platform) so the merchant can turn it off and the counter stays honest.
  const rules = rawRules.filter((r) => {
    if (optimistic[r.ruleCode] ?? r.enabled) return true;
    const m = r.ruleCode.match(/^(R\d{3})/);
    return m ? allowedPrefixes.has(m[1]!) : false;
  });
  // Compute activeCount from displayed state (optimistic updates applied)
  // so the counter reflects toggles immediately without waiting for server refetch.
  const activeCount = rules.filter((r) =>
    optimistic[r.ruleCode] !== undefined ? optimistic[r.ruleCode] : r.enabled
  ).length;

  // P5 — Codex audit gap: R001+R009 both ENFORCE → R009 shadowed by R001
  // under CEL first-match-wins. In the WP SPA `enabled` toggles binary state;
  // backend `deriveTrustRuleMode(_, true) === 'ENFORCE'` so an enabled rule is
  // effectively in ENFORCE mode here.
  const isRuleEffectivelyEnforced = (code: string): boolean => {
    const r = rules.find((x) => x.ruleCode === code);
    if (!r) return false;
    return optimistic[code] !== undefined ? optimistic[code]! : r.enabled;
  };
  const showR001R009Redundancy =
    isRuleEffectivelyEnforced("R001.verified-agent-required") &&
    isRuleEffectivelyEnforced("R009.agent-verification-required");

  // P4 — Codex audit gap R002: when R001 is OFF and R002 is ENFORCE, R002 only
  // blocks tokens that are presented but invalid. Surface a warning so the
  // merchant either enables R001 upstream or sets R002.requireTokenPresent=true
  // (the latter requires a UI param toggle that will land with the embed PUT
  // payload extension in a follow-up). Banner-only for now in the WP SPA.
  const showR002WithoutR001Warning =
    !isRuleEffectivelyEnforced("R001.verified-agent-required") &&
    isRuleEffectivelyEnforced("R002.signature-spoof-block");
  // `isSuccess` y no `!isLoading`: si la consulta falla, `statsData` queda
  // vacío y CADA regla parecería «sin evaluaciones» — un fallo de red pintado
  // como calma.
  const statsLoaded = statsQuery.isSuccess && statsQuery.data !== undefined;
  const statsData = statsQuery.data?.rules ?? [];
  const statsByRule = Object.fromEntries(statsData.map((s) => [s.ruleCode, s]));

  const categoryOrder = [
    "identity",
    "behavior",
    "transaction",
    "postsale",
    "general",
  ] as const;
  const rulesByCategory: Record<string, typeof rules> = {};
  for (const cat of categoryOrder) rulesByCategory[cat] = [];
  for (const rule of rules) {
    const cat =
      (
        t.misReglas.rulesMeta as Record<
          string,
          { category: string } | undefined
        >
      )[rule.ruleCode]?.category ?? "other";
    if (!rulesByCategory[cat]) rulesByCategory[cat] = [];
    (rulesByCategory[cat] as typeof rules).push(rule);
  }

  return (
    <div className="max-w-3xl space-y-6 p-6">
      <h1 className="text-xl font-semibold text-gray-900">
        {t.misReglas.title}
      </h1>

      <TrustLadder />

      {/* Toasts */}
      <div className="fixed right-4 top-4 z-50 space-y-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rounded-lg px-4 py-3 text-sm font-medium shadow-lg ${
              toast.type === "success"
                ? "bg-green-600 text-white"
                : "bg-red-600 text-white"
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>

      <div className="rounded border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
        <p>{t.misReglas.infoNotice}</p>
        <p className="mt-1">{t.misReglas.humanCheckoutAssistantNote}</p>
      </div>

      {rulesQuery.isError && (
        <div className="rounded border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          {t.misReglas.errorNotice}
        </div>
      )}

      {/* avisos de BLOQUE (lectura fallida, sin
          justificantes de bloqueo): una sola vez para toda la lista, no
          repetidos en cada regla. */}
      <RuleImpactReadFailedNotice
        c={t.misReglas.impact}
        response={impactData}
        hasOtherError={impactOtherError}
      />
      <RuleOutcomeGlobalNotice
        c={t.misReglas.outcome}
        response={outcomeData}
        hasOtherError={outcomeOtherError}
      />

      {/* P5 — Codex audit UX gap: R001+R009 redundancy informational alert. */}
      {showR001R009Redundancy && (
        <div
          role="alert"
          className="rounded border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800"
        >
          {t.misReglas.r001r009Redundancy}
        </div>
      )}

      {/* P4 — Codex audit UX gap R002: R002 sin R001 sólo bloquea tokens
          inválidos presentados. Recordatorio al merchant. El toggle dedicado
          R002.params.requireTokenPresent llegará junto con la extensión del
          PUT del embed en un follow-up. */}
      {showR002WithoutR001Warning && (
        <div
          role="alert"
          className="rounded border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          {t.misReglas.r002WithoutR001}
        </div>
      )}

      {/* Reglas por categoría */}
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-6 py-4">
          <h2 className="font-semibold text-gray-900">
            {t.misReglas.rulesByCategoryTitle}
          </h2>
          <div className="mt-1">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                activeCount > 0
                  ? "bg-green-100 text-green-700"
                  : "bg-gray-100 text-gray-500"
              }`}
            >
              {t.misReglas.activeCountLabel
                .replace("{{active}}", String(activeCount))
                .replace("{{total}}", String(rules.length))}
            </span>
          </div>
        </div>
        <div className="px-6 py-4">
          {rulesQuery.isLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="mb-4 h-16 animate-pulse rounded-lg bg-gray-100"
                />
              ))
            : categoryOrder.map((cat) => {
                const catRules = rulesByCategory[cat] ?? [];
                if (catRules.length === 0) return null;
                const catLabel =
                  (t.misReglas.categoryLabels as Record<string, string>)[cat] ??
                  cat;
                return (
                  <div key={cat} className="mb-4">
                    <div className="flex items-center gap-1.5 border-b-2 border-gray-100 pb-1 pt-2 text-xs font-bold uppercase tracking-wider text-gray-400">
                      <span>{CATEGORY_ICON[cat]}</span>
                      {catLabel}
                    </div>
                    {catRules.map((rule) => (
                      <RuleToggle
                        key={rule.ruleCode}
                        rule={{
                          ...rule,
                          optimisticEnabled: optimistic[rule.ruleCode],
                          optimisticHuman: optimisticHuman[rule.ruleCode],
                        }}
                        onHumanCheckoutChange={(
                          ruleCode,
                          applyToHumanCheckout,
                          enabled
                        ) =>
                          toggleMutation.mutate({
                            ruleCode,
                            enabled,
                            applyToHumanCheckout,
                          })
                        }
                        metaState={metaState}
                        stat={statsByRule[rule.ruleCode] ?? null}
                        statsLoaded={statsLoaded}
                        impact={impactData}
                        outcome={outcomeData}
                        onToggle={(ruleCode, enabled, params) =>
                          toggleMutation.mutate({ ruleCode, enabled, params })
                        }
                        onSaveParams={(ruleCode, params, enabled) =>
                          toggleMutation.mutate({ ruleCode, enabled, params })
                        }
                        onParamsRequired={(ruleTitle, requiredFields) => {
                          const hint =
                            (
                              t.misReglas as unknown as {
                                paramsRequiredError?: string;
                              }
                            ).paramsRequiredError ??
                            "Required parameter missing:";
                          addToast(
                            `${hint} ${requiredFields.join(" / ")} — ${ruleTitle}`,
                            "error"
                          );
                        }}
                        isPending={pendingRules.has(rule.ruleCode)}
                        t={t}
                      />
                    ))}
                  </div>
                );
              })}
        </div>
      </section>

      {/* Explicación */}
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-6 py-4">
          <h2 className="font-semibold text-gray-900">
            {t.misReglas.howItWorksTitle}
          </h2>
        </div>
        <div className="space-y-3 p-6 text-sm">
          <div className="flex gap-3">
            <span className="text-lg">🟢</span>
            <p className="text-gray-600">
              <strong className="text-gray-900">
                {t.misReglas.howInactiveLabel}
              </strong>{" "}
              {t.misReglas.howInactive}
            </p>
          </div>
          <div className="flex gap-3">
            <span className="text-lg">🔴</span>
            <p className="text-gray-600">
              <strong className="text-gray-900">
                {t.misReglas.howActiveLabel}
              </strong>{" "}
              {t.misReglas.howActive}
            </p>
          </div>
          <div className="flex gap-3">
            <span className="text-lg">📊</span>
            <p className="text-gray-600">
              <strong className="text-gray-900">
                {t.misReglas.howStatsLabel}
              </strong>{" "}
              {t.misReglas.howStats}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default MisReglas;
