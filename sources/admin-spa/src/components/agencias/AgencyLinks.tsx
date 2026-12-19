/**
 * «Ajustes › Agencias con acceso»: qué agencias ven tu tienda y retirarles el acceso.
 * Mismas palabras y acciones que el panel de Trusteed. La agencia no ve ni decide las
 * aprobaciones de compras, y aquí tampoco se habla de ellas.
 */
import React, { useState } from "react";
import { useLocale, useT } from "../../lib/i18n.js";
import { formatUtcDateTime } from "../../lib/dateFormat.js";
import { fill } from "../inicio/format.js";
import {
  useAgencyAction,
  useAgencyLinks,
  useAgencyLog,
  type AgencyLink,
} from "./hooks.js";

const LogView = ({ id }: { id: string }): React.ReactElement => {
  const t = useT().agencias;
  const locale = useLocale();
  const log = useAgencyLog(id);
  const when = (iso: string | null): string =>
    iso === null ? "" : formatUtcDateTime(iso, locale);
  if (log.isError) return <p role="alert">{t.logError}</p>;
  if (!log.data) return <p>{t.loading}</p>;
  const { accesses, changes } = log.data;
  return (
    <div className="space-y-2 text-xs text-gray-700">
      <ul>
        {accesses.length === 0 && <li>{t.noAccessYet}</li>}
        {accesses.map((a, i) => (
          <li key={i}>
            {when(a.at)} · {a.person ?? t.unknownPerson} · {a.resource}
          </li>
        ))}
      </ul>
      <ul>
        {changes.map((c, i) => (
          <li key={i}>
            {when(c.at)} · {t.changes[c.type] ?? c.type}
            {c.person !== null && ` · ${c.person}`}
          </li>
        ))}
      </ul>
    </div>
  );
};

export const AgencyLinks = (): React.ReactElement => {
  const t = useT().agencias;
  const locale = useLocale();
  const links = useAgencyLinks();
  const act = useAgencyAction();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [logOpen, setLogOpen] = useState<string | null>(null);
  const rows = (links.data ?? []).filter((l) => l.status !== "REVOKED");
  const name = (l: AgencyLink): string =>
    l.agencyName ?? l.agencyId.slice(0, 8);
  const status = (l: AgencyLink): string =>
    l.pendingConfirmation
      ? t.statusPending
      : l.status === "ACTIVE"
        ? t.statusActive
        : t.statusPaused;

  return (
    <div className="max-w-3xl space-y-4 p-6">
      <p className="text-sm text-gray-700">{t.intro}</p>
      {links.isError && <p role="alert">{t.loadError}</p>}
      {links.data && rows.length === 0 && (
        <p className="text-sm text-gray-700">{t.empty}</p>
      )}
      <ul className="divide-y divide-gray-100">
        {rows.map((l) => (
          <li key={l.id} className="space-y-2 py-3 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              <strong>{name(l)}</strong>
              <span>
                {l.scope === "manage" ? t.scopeManage : t.scopeRead}
                {l.acceptedAt
                  ? ` · ${fill(t.since, {
                      date: formatUtcDateTime(l.acceptedAt, locale, {
                        dateStyle: "medium",
                      }),
                    })}`
                  : ""}
              </span>
              <span className="font-semibold">{status(l)}</span>
            </div>
            <p className="text-xs text-gray-700">
              {l.lastAccess
                ? `${t.lastAccess}: ${formatUtcDateTime(l.lastAccess.at, locale)}${l.lastAccess.person ? `, ${l.lastAccess.person}` : ""}`
                : t.noAccessYet}
            </p>
            {confirming === l.id && (
              <p role="alert" className="text-xs">
                {fill(t.withdrawWarning, { name: name(l) })}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {l.pendingConfirmation && (
                <button
                  type="button"
                  className="rounded border px-3 py-1"
                  disabled={act.isPending}
                  onClick={() => act.mutate({ id: l.id, kind: "confirm" })}
                >
                  {t.confirm}
                </button>
              )}
              <button
                type="button"
                className="rounded border px-3 py-1"
                aria-expanded={logOpen === l.id}
                onClick={() => setLogOpen(logOpen === l.id ? null : l.id)}
              >
                {t.viewLog}
              </button>
              {confirming === l.id ? (
                <>
                  <button
                    type="button"
                    className="rounded border px-3 py-1"
                    disabled={act.isPending}
                    onClick={() => {
                      setConfirming(null);
                      act.mutate({ id: l.id, kind: "revoke" });
                    }}
                  >
                    {t.withdrawYes}
                  </button>
                  <button
                    type="button"
                    className="px-3 py-1"
                    onClick={() => setConfirming(null)}
                  >
                    {t.cancel}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="rounded border px-3 py-1"
                  onClick={() => setConfirming(l.id)}
                >
                  {t.withdraw}
                </button>
              )}
            </div>
            {logOpen === l.id && <LogView id={l.id} />}
          </li>
        ))}
      </ul>
      {act.isError && <p role="alert">{t.actionError}</p>}
    </div>
  );
};

export default AgencyLinks;
