import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { useT, type Translations } from "../../lib/i18n.js";
import { navigate } from "../../lib/navigate.js";
import { fill } from "./format.js";
import { StatusIcon, type IconKind } from "./StatusIcon.js";
import { BTN_PRIMARY, BTN_SECONDARY, SKELETON } from "./ui.js";
import { deriveView } from "./queryState.js";
import { useAgents, useOverview, useRuleStats } from "./hooks.js";
import { summarizeAgents } from "./AgentsKpi.js";
import { usePendingApprovalsCount } from "../aprobaciones/hooks.js";

// Respuesta de POST /v1/embed/trust/keys/activate (201 creada / 200 idempotente).
const ActivateKeyResponseSchema = z.object({
  activated: z.boolean(),
  kid: z.string(),
});

type Severity = "critical" | "warning";

interface Item {
  readonly id: string;
  readonly severity: Severity;
  readonly title: string;
  readonly detail?: string;
  readonly action: React.ReactNode;
}

const ICON: Record<Severity, IconKind> = {
  critical: "attention",
  warning: "attention",
};

const ORDER: Record<Severity, number> = { critical: 0, warning: 1 };

/** Único CTA primario de la pantalla: activa la clave de firma. */
const ActivateProtection = (): React.ReactElement => {
  const t = useT();
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: () =>
      apiClient.post(
        "/v1/embed/trust/keys/activate",
        {},
        ActivateKeyResponseSchema
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["inicio", "overview"] });
    },
  });
  return (
    <div>
      <button
        type="button"
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending}
        className={BTN_PRIMARY}
      >
        {mutation.isPending ? t.inicio.activating : t.inicio.activate}
      </button>
      {mutation.isError && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {t.inicio.activateError}{" "}
          {mutation.error instanceof Error
            ? mutation.error.message
            : t.common.errorUnknown}
        </p>
      )}
    </div>
  );
};

const secondary = (
  label: string,
  section: string,
  hash?: string
): React.ReactElement => (
  <button
    type="button"
    onClick={() => navigate(section, hash)}
    className={BTN_SECONDARY}
  >
    {label}
  </button>
);

const plural = (one: string, many: string, n: number): string =>
  n === 1 ? one : fill(many, { count: n });

const severityLabel = (s: Severity, t: Translations): string =>
  s === "critical" ? t.inicio.severityCritical : t.inicio.severityWarning;

/**
 * Excepciones, ordenadas por severidad. Vacío = «Todo en orden», pero SOLO si
 * se pudo comprobar todo: si una fuente falló o falta permiso, no se afirma que
 * esté todo bien (sería un cero inventado).
 */
export const AttentionBlock = (): React.ReactElement => {
  const t = useT();
  const overview = useOverview();
  const agents = useAgents();
  const stats = useRuleStats();
  const approvals = usePendingApprovalsCount();
  const views = [overview, agents, stats, approvals].map(deriveView);
  const loading = views.some((v) => v.state === "loading");
  const unchecked = views.some(
    (v) => v.state === "error" || v.state === "forbidden"
  );

  const items: Item[] = [];
  // 2026-10-11 — una compra pausada caduca (60 min): es lo más urgente.
  if (approvals.data !== undefined && approvals.data.count > 0) {
    items.push({
      id: "approvals-pending",
      severity: "critical",
      title: plural(
        t.inicio.attentionApprovalsOne,
        t.inicio.attentionApprovalsMany,
        approvals.data.count
      ),
      detail: t.inicio.attentionApprovalsDesc,
      action: secondary(
        t.inicio.attentionApprovalsAction,
        "mis-ventas",
        "#aprobaciones"
      ),
    });
  }
  if (overview.data !== undefined) {
    if (overview.data.keysStatus === null) {
      items.push({
        id: "protection",
        severity: "critical",
        title: t.inicio.attentionProtectionTitle,
        detail: t.inicio.attentionProtectionDesc,
        action: <ActivateProtection />,
      });
    }
    (overview.data.complianceSummary.actions ?? []).forEach((a) => {
      if (a.severity === "critical" || a.severity === "warning") {
        items.push({
          id: `compliance-${a.id}`,
          severity: a.severity,
          title: a.title,
          action: secondary(t.inicio.attentionComplianceAction, "trust-center"),
        });
      }
    });
  }
  if (agents.data !== undefined) {
    const { pending } = summarizeAgents(agents.data.items);
    if (pending > 0) {
      items.push({
        id: "agents-pending",
        severity: "warning",
        title: plural(
          t.inicio.attentionAgentsOne,
          t.inicio.attentionAgentsMany,
          pending
        ),
        action: secondary(t.inicio.attentionAgentsAction, "agentes"),
      });
    }
  }
  const sorted = [...items].sort(
    (a, b) => ORDER[a.severity] - ORDER[b.severity]
  );

  return (
    <section
      aria-labelledby="inicio-attention"
      className="rounded-lg border border-gray-300 bg-white p-4"
      data-testid="attention"
    >
      <h2
        id="inicio-attention"
        className="mb-3 text-base font-semibold text-gray-900"
      >
        {t.inicio.attentionTitle}
      </h2>
      {sorted.length > 0 && (
        <ul className="space-y-3">
          {sorted.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-900">
                  <StatusIcon kind={ICON[item.severity]} />
                  <span>{severityLabel(item.severity, t)}:</span>
                  <span>{item.title}</span>
                </p>
                {item.detail !== undefined && (
                  <p className="text-sm text-gray-800">{item.detail}</p>
                )}
              </div>
              {item.action}
            </li>
          ))}
        </ul>
      )}
      {sorted.length === 0 && loading && (
        <div
          role="status"
          aria-label={t.inicio.attentionChecking}
          className={`h-6 w-64 ${SKELETON}`}
        />
      )}
      {sorted.length === 0 && !loading && !unchecked && (
        <p
          className="flex items-center gap-1.5 text-sm text-green-800"
          role="status"
        >
          <StatusIcon kind="ok" />
          {t.inicio.attentionAllClear}
        </p>
      )}
      {!loading && unchecked && (
        <p className="mt-3 text-sm text-gray-800" role="status">
          {t.inicio.attentionPartial}
        </p>
      )}
    </section>
  );
};
