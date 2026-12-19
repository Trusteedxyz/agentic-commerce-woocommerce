import React from "react";
import { useT, useLocale } from "../../lib/i18n.js";
import { navigate } from "../../lib/navigate.js";
import { fill, formatUtc } from "./format.js";
import { KpiCard, KpiDetail, KpiValue, type KpiState } from "./KpiCard.js";
import { deriveView } from "./queryState.js";
import { useAgents, useGuestAgents, type AgentsResponse } from "./hooks.js";

export const summarizeAgents = (
  items: AgentsResponse["items"]
): {
  readonly active: number;
  readonly pending: number;
} => ({
  // «Activo» = admitido a operar (permitido o en prueba); bloqueado no cuenta.
  active: items.filter((a) => a.state === "allow" || a.state === "probation")
    .length,
  pending: items.filter((a) => a.state === "pending").length,
});

/** ¿Quién me compra y qué espera mi decisión? */
export const AgentsKpi = (): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const q = useAgents();
  const view = deriveView(q);
  const items = q.data?.items ?? [];
  const s = summarizeAgents(items);
  // Invitados: lista aparte. Sin agentes propios, la tarjeta depende de ella: no
  // puede decir «no hay invitados» si aún carga o falló.
  const gq = useGuestAgents();
  const gview = deriveView(gq);
  const guests = (gq.data?.items ?? []).filter((g) => !g.revoked).length;
  const guestsText =
    guests === 1
      ? t.inicio.agentsGuestsOne
      : fill(t.inicio.agentsGuestsMany, { count: guests });
  const waitingGuests =
    view.state === "ready" && items.length === 0 && gview.state !== "ready";
  const empty =
    view.state === "ready" &&
    items.length === 0 &&
    gview.state === "ready" &&
    guests === 0;
  const state: KpiState = empty
    ? "empty"
    : waitingGuests
      ? gview.state
      : view.state;

  return (
    <KpiCard
      testId="agents"
      name={t.inicio.agentsName}
      question={t.inicio.agentsQuestion}
      period={t.inicio.agentsPeriod}
      state={state}
      delayedNote={
        view.delayed
          ? fill(t.inicio.kpiDelayed, {
              date: formatUtc(new Date(q.dataUpdatedAt).toISOString(), locale),
            })
          : null
      }
      onRetry={() => {
        void q.refetch();
        void gq.refetch();
      }}
      linkLabel={t.inicio.agentsLink}
      onLink={() => navigate("agentes")}
    >
      {empty ? (
        <>
          <KpiValue>{t.inicio.agentsEmpty}</KpiValue>
          <KpiDetail>{t.inicio.agentsEmptyDetail}</KpiDetail>
        </>
      ) : (
        <>
          <KpiValue>
            {items.length === 0
              ? guestsText
              : s.active === 1
                ? t.inicio.agentsActiveOne
                : fill(t.inicio.agentsActiveMany, { count: s.active })}
          </KpiValue>
          {s.pending > 0 && (
            <KpiDetail>
              {s.pending === 1
                ? t.inicio.agentsPendingOne
                : fill(t.inicio.agentsPendingMany, { count: s.pending })}
            </KpiDetail>
          )}
          {items.length > 0 && guests > 0 && (
            <KpiDetail>{guestsText}</KpiDetail>
          )}
        </>
      )}
    </KpiCard>
  );
};
