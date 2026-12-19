/**
 * Lista de compras de agentes que esperan la aprobación del comerciante, con
 * Aprobar / Rechazar (2026-10-11). Vive en «Mis ventas» → «Por aprobar».
 *
 * Lo que se enseña es lo que hace falta para decidir: qué regla lo pidió, el
 * importe y los artículos (guardados por el servidor al pausar, no lo que
 * declara el agente), el agente y cuánto queda.
 */
import React, { useEffect, useState } from "react";
import { useLocale, useT, type Translations } from "../../lib/i18n.js";
import { fill, formatMoney } from "../inicio/format.js";
import {
  statusOf,
  useDecideApproval,
  usePendingApprovals,
  type PendingApproval,
} from "./hooks.js";

const ruleLabel = (code: string, t: Translations): string => {
  const a = t.aprobaciones;
  switch (code) {
    case "R043":
      return a.ruleR043;
    case "R044":
      return a.ruleR044;
    case "R066":
      return a.ruleR066;
    case "R067":
      return a.ruleR067;
    case "R070":
      return a.ruleR070;
    default:
      return code;
  }
};

const reasonLabel = (code: string, t: Translations): string => {
  const a = t.aprobaciones;
  return code === "R043"
    ? a.reasonR043
    : code === "R070"
      ? a.reasonR070
      : ruleLabel(code, t);
};

export const minutesLeft = (expiresAt: string, nowMs: number): number =>
  Math.max(0, Math.floor((Date.parse(expiresAt) - nowMs) / 60_000));

type Decision = "approve" | "reject";

const Item = ({
  p,
  now,
  onDecided,
}: {
  p: PendingApproval;
  now: number;
  onDecided: (p: PendingApproval, decision: Decision) => void;
}): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const decide = useDecideApproval();
  const a = t.aprobaciones;
  const min = minutesLeft(p.expiresAt, now);
  const status = statusOf(decide.error);
  const errorText =
    status === 410
      ? a.decisionExpired
      : status === 409
        ? a.decisionAlreadyResolved
        : decide.error instanceof Error
          ? `${a.decisionError} ${decide.error.message}`
          : null;
  const decideWith = (decision: Decision): void =>
    decide.mutate(
      { id: p.id, decision },
      { onSuccess: () => onDecided(p, decision) }
    );
  const lines = p.lines ?? [];
  const items =
    p.cart?.itemCount == null
      ? null
      : p.cart.itemCount === 1
        ? a.itemsOne
        : fill(a.itemsMany, { count: p.cart.itemCount });

  return (
    <li
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3"
      data-testid={`aprobacion-${p.id}`}
    >
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-semibold text-gray-900">
          {p.cart !== null
            ? formatMoney(
                (p.cart.totalCents / 100).toFixed(2),
                p.cart.currency,
                locale
              )
            : a.amountUnknown}
          {items !== null && (
            <span className="font-normal text-gray-700"> · {items}</span>
          )}
        </p>
        <p className="text-sm text-gray-800">{ruleLabel(p.ruleCode, t)}</p>
        {p.reasons !== undefined && p.reasons.length > 1 && (
          <ul
            data-testid={`aprobacion-motivos-${p.id}`}
            className="list-disc pl-5 text-sm text-gray-800"
          >
            {p.reasons.map((c) => (
              <li key={c}>{reasonLabel(c, t)}</li>
            ))}
          </ul>
        )}
        {lines.length > 0 && (
          <ul className="list-none space-y-0.5 py-1 text-sm text-gray-900">
            {lines.map((l, i) => (
              <li key={`${l.sku ?? l.name}-${i}`}>
                {l.quantity} × {l.name}
                {l.variant !== undefined && ` (${l.variant})`}
                {l.sku !== undefined && (
                  <span className="text-xs text-gray-600"> · {l.sku}</span>
                )}
                {l.unitPrice !== undefined && p.cart !== null && (
                  <span className="text-gray-700">
                    {" · "}
                    {formatMoney(
                      l.unitPrice.toFixed(2),
                      p.cart.currency,
                      locale
                    )}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-gray-600">
          {p.agentId !== null && (
            <span>
              {a.agent}: {p.agentId.slice(0, 24)}
              {" · "}
            </span>
          )}
          {min > 0 ? fill(a.expiresIn, { min }) : a.expiresSoon}
        </p>
        {errorText !== null && (
          <p className="text-sm text-red-700" role="alert">
            {errorText}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={decide.isPending}
          onClick={() => decideWith("approve")}
          className="rounded bg-green-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
        >
          {decide.isPending ? a.deciding : a.approve}
        </button>
        <button
          type="button"
          disabled={decide.isPending}
          onClick={() => decideWith("reject")}
          className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
        >
          {a.reject}
        </button>
      </div>
    </li>
  );
};

/**
 * Lo decidido se queda en pantalla: al guardar, la lista se recarga y la
 * pendiente deja de existir en el servidor, así que sin esto la tarjeta
 * desaparecía sin decir nada (2026-10-26).
 */
const Decided = ({
  p,
  decision,
  onDismiss,
}: {
  p: PendingApproval;
  decision: Decision;
  onDismiss: () => void;
}): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const a = t.aprobaciones;
  const approved = decision === "approve";
  return (
    <li
      role="status"
      data-testid={`decidida-${p.id}`}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 ${
        approved ? "border-green-300 bg-green-50" : "border-gray-300 bg-gray-50"
      }`}
    >
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-semibold text-gray-900">
          {approved ? a.approvedTitle : a.rejectedTitle}
          {p.cart !== null && (
            <span className="font-normal text-gray-700">
              {" · "}
              {formatMoney(
                (p.cart.totalCents / 100).toFixed(2),
                p.cart.currency,
                locale
              )}
            </span>
          )}
        </p>
        <p className="text-sm text-gray-800">
          {approved ? a.approvedDetail : a.rejectedDetail}
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
      >
        {a.dismiss}
      </button>
    </li>
  );
};

export const PendingApprovals = (): React.ReactElement => {
  const t = useT();
  const a = t.aprobaciones;
  const q = usePendingApprovals();
  const [now, setNow] = useState(() => Date.now());
  const [decided, setDecided] = useState<
    ReadonlyArray<{ p: PendingApproval; decision: Decision }>
  >([]);
  const decidedIds = new Set(decided.map((d) => d.p.id));
  const pendientes = (q.data?.items ?? []).filter((p) => !decidedIds.has(p.id));
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="space-y-3 p-6" aria-labelledby="aprobaciones-title">
      <h2
        id="aprobaciones-title"
        className="text-base font-semibold text-gray-900"
      >
        {a.title}
      </h2>
      <p className="text-sm text-gray-700">{a.intro}</p>
      {q.isLoading && (
        <p className="text-sm text-gray-500" role="status">
          {a.loading}
        </p>
      )}
      {q.isError && (
        <p className="text-sm text-red-700" role="alert">
          {a.errorLoading}{" "}
          {q.error instanceof Error ? q.error.message : t.common.errorUnknown}
        </p>
      )}
      {q.data !== undefined &&
        pendientes.length === 0 &&
        decided.length === 0 && (
          <p className="text-sm text-gray-700" role="status">
            {a.empty}
          </p>
        )}
      {(pendientes.length > 0 || decided.length > 0) && (
        <ul className="space-y-3" aria-label={a.listLabel}>
          {decided.map((d) => (
            <Decided
              key={d.p.id}
              p={d.p}
              decision={d.decision}
              onDismiss={() =>
                setDecided((prev) => prev.filter((x) => x.p.id !== d.p.id))
              }
            />
          ))}
          {pendientes.map((p) => (
            <Item
              key={p.id}
              p={p}
              now={now}
              onDecided={(item, decision) =>
                setDecided((prev) => [...prev, { p: item, decision }])
              }
            />
          ))}
        </ul>
      )}
    </section>
  );
};

export default PendingApprovals;
