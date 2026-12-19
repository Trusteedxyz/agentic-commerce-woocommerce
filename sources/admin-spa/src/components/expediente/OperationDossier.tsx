/**
 * «Expediente de la operación»: sub-vista de «Mis pedidos»
 * (sin sección nueva en el menú de los hosts). Cadena corta de pasos; cada
 * hecho con su estado en TEXTO (el icono acompaña, no sustituye), su fuente y
 * su fecha. Un paso pendiente o un recibo vencido se cuentan como están, no
 * como error. No lleva datos del comprador: el API no los entrega.
 *
 * Los textos de cada hecho (`text`, `label`, `source`), las incoherencias y las
 * siguientes acciones los redacta el servidor en el idioma del panel (`?lang=`);
 * aquí se traduce la carcasa, los estados y los títulos.
 */
import React, { useEffect, useRef } from "react";
import { useLocale, useT } from "../../lib/i18n.js";
import { formatUtcDateTime } from "../../lib/dateFormat.js";
import { fill } from "../inicio/format.js";
import { statusOf } from "../aprobaciones/hooks.js";
import { useOperationDossier, type DossierFact } from "./hooks.js";

const STATE_ICON: Record<string, string> = {
  confirmed: "✓",
  pending: "…",
  failed: "✕",
  unavailable: "–",
  read_failed: "!",
  none: "○",
};

const STATE_CLASS: Record<string, string> = {
  confirmed: "bg-green-100 text-green-800",
  pending: "bg-amber-100 text-amber-800",
  failed: "bg-red-100 text-red-800",
  read_failed: "bg-red-100 text-red-800",
  unavailable: "bg-gray-100 text-gray-700",
  none: "bg-gray-100 text-gray-700",
};

const FactItem = ({ fact }: { fact: DossierFact }): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const label = t.expediente.state[fact.state] ?? fact.state;
  return (
    <li className="rounded border border-gray-200 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATE_CLASS[fact.state] ?? STATE_CLASS["none"]}`}
        >
          <span aria-hidden="true">{STATE_ICON[fact.state] ?? "○"} </span>
          {label}
        </span>
        {fact.data?.overdue === true && (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900 ring-1 ring-amber-200">
            {t.expediente.overdueBadge}
          </span>
        )}
        <span className="text-xs text-gray-500">{fact.label}</span>
      </div>
      <p className="mt-1 text-sm text-gray-800">{fact.text}</p>
      <p className="mt-1 text-xs text-gray-500">
        {t.expediente.sourceLabel}: <span>{fact.source}</span>
        {fact.at !== null && <> · {formatUtcDateTime(fact.at, locale)}</>}
      </p>
    </li>
  );
};

const Notes = ({
  title,
  items,
}: {
  title: string;
  items: readonly string[];
}): React.ReactElement | null =>
  items.length === 0 ? null : (
    <section className="mt-6">
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">
        {items.map((s, i) => (
          <li key={`${i}-${s}`}>{s}</li>
        ))}
      </ul>
    </section>
  );

export const OperationDossier = ({
  operationId,
  onBack,
}: {
  operationId: string;
  onBack: () => void;
}): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const q = useOperationDossier(operationId, locale);
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Al abrir, el foco pasa al título: quien usa lector de pantalla oye dónde está.
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const back = (
    <button
      type="button"
      onClick={onBack}
      className="mb-4 text-sm text-blue-600 hover:text-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <span aria-hidden="true">← </span>
      {t.expediente.back}
    </button>
  );

  let body: React.ReactElement;
  if (q.isLoading) {
    body = (
      <p role="status" className="text-sm text-gray-500">
        {t.expediente.loading}
      </p>
    );
  } else if (q.isError) {
    const notFound = statusOf(q.error) === 404;
    body = (
      <div
        role="alert"
        className="rounded border border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-800"
      >
        <p>{notFound ? t.expediente.notFound : t.expediente.unreadable}</p>
        {!notFound && (
          <button
            type="button"
            onClick={() => void q.refetch()}
            className="mt-2 text-blue-600 underline hover:text-blue-800"
          >
            {t.expediente.retry}
          </button>
        )}
      </div>
    );
  } else if (q.data) {
    const d = q.data;
    body = (
      <>
        <p className="mb-4 text-xs text-gray-500">
          {fill(t.expediente.updatedAt, {
            date: formatUtcDateTime(d.generatedAt, locale),
          })}
        </p>
        <ol aria-label={t.expediente.stepsAriaLabel} className="space-y-5">
          {d.steps.map((step) => (
            <li key={step.key}>
              <h3 className="mb-2 text-sm font-semibold text-gray-900">
                {t.expediente.steps[step.key] ?? step.title}
              </h3>
              <ul className="space-y-2">
                {step.facts.map((f) => (
                  <FactItem key={f.key} fact={f} />
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <Notes title={t.expediente.incoherencesTitle} items={d.incoherences} />
        <Notes title={t.expediente.nextActionsTitle} items={d.nextActions} />
      </>
    );
  } else {
    body = <></>;
  }

  return (
    <section className="p-6" aria-labelledby="expediente-title">
      {back}
      <h2
        id="expediente-title"
        ref={titleRef}
        tabIndex={-1}
        className="text-lg font-semibold text-gray-900 focus:outline-none"
      >
        {t.expediente.title}
      </h2>
      <p className="mb-4 mt-1 text-sm text-gray-500">{t.expediente.intro}</p>
      {body}
    </section>
  );
};
