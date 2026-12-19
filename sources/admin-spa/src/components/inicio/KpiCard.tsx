import React from "react";
import { useT } from "../../lib/i18n.js";
import { fill } from "./format.js";
import { StatusIcon, type IconKind } from "./StatusIcon.js";
import { BTN_SECONDARY, LINK, SKELETON } from "./ui.js";

/**
 * Los cinco estados de un indicador. «parcial/retrasado» no es un estado
 * aparte sino un aviso (`delayedNote`) sobre datos que sí se muestran.
 */
export type KpiState = "loading" | "ready" | "empty" | "error" | "forbidden";

export type KpiTone = "ok" | "attention" | "neutral";

const TONE_ICON: Record<KpiTone, IconKind> = {
  ok: "ok",
  attention: "attention",
  neutral: "neutral",
};

const TONE_TEXT: Record<KpiTone, string> = {
  ok: "text-green-800",
  attention: "text-amber-800",
  neutral: "text-gray-700",
};

export interface KpiCardProps {
  readonly testId: string;
  readonly name: string;
  readonly question: string;
  readonly period?: string;
  readonly state: KpiState;
  readonly tone?: KpiTone;
  /** Texto corto de estado que acompaña al icono («Activa», «Sin activar»…). */
  readonly statusLabel?: string;
  readonly delayedNote?: string | null;
  readonly onRetry: () => void;
  readonly linkLabel: string;
  readonly onLink: () => void;
  readonly children?: React.ReactNode;
}

export const KpiValue = ({
  children,
}: {
  readonly children: React.ReactNode;
}): React.ReactElement => (
  <p className="text-2xl font-semibold leading-tight text-gray-900">
    {children}
  </p>
);

export const KpiDetail = ({
  children,
}: {
  readonly children: React.ReactNode;
}): React.ReactElement => <p className="text-sm text-gray-700">{children}</p>;

const KpiBody = (props: KpiCardProps): React.ReactElement => {
  const t = useT();
  const tone = props.tone ?? "neutral";
  switch (props.state) {
    case "loading":
      return (
        <div
          role="status"
          aria-label={fill(t.inicio.kpiLoading, { name: props.name })}
          className="space-y-2"
        >
          <div className={`h-8 w-24 ${SKELETON}`} />
          <div className={`h-4 w-32 ${SKELETON}`} />
        </div>
      );
    case "error":
      return (
        <div role="alert" className="space-y-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-red-700">
            <StatusIcon kind="error" />
            {t.inicio.kpiErrorTitle}
          </p>
          <p className="text-sm text-gray-700">{t.inicio.kpiErrorBody}</p>
          <button
            type="button"
            onClick={props.onRetry}
            className={BTN_SECONDARY}
          >
            {t.inicio.kpiRetry}
          </button>
        </div>
      );
    case "forbidden":
      return (
        <div role="status" className="space-y-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
            <StatusIcon kind="lock" />
            {t.inicio.kpiForbiddenTitle}
          </p>
          <p className="text-sm text-gray-700">{t.inicio.kpiForbiddenBody}</p>
        </div>
      );
    default:
      return (
        <div className="space-y-1.5">
          {props.statusLabel !== undefined && (
            <p
              className={`flex items-center gap-1.5 text-sm font-semibold ${TONE_TEXT[tone]}`}
            >
              <StatusIcon kind={TONE_ICON[tone]} />
              {props.statusLabel}
            </p>
          )}
          {props.children}
          {props.delayedNote !== undefined && props.delayedNote !== null && (
            <p className="text-xs text-amber-800" role="status">
              {props.delayedNote}
            </p>
          )}
        </div>
      );
  }
};

/** Tarjeta de un indicador: con su pregunta, su periodo y su enlace de detalle. */
export const KpiCard = (props: KpiCardProps): React.ReactElement => {
  const headingId = `kpi-${props.testId}`;
  const showLink = props.state === "ready" || props.state === "empty";
  return (
    <li
      className="flex flex-col justify-between gap-3 rounded-lg border border-gray-300 bg-white p-4"
      data-testid={`kpi-${props.testId}`}
      data-state={props.state}
    >
      <div className="space-y-3">
        <div>
          <h3 id={headingId} className="text-sm font-semibold text-gray-900">
            {props.name}
          </h3>
          <p className="text-xs text-gray-700">{props.question}</p>
          {props.period !== undefined && (
            <p className="text-xs text-gray-600">{props.period}</p>
          )}
        </div>
        <KpiBody {...props} />
      </div>
      {showLink && (
        <button
          type="button"
          onClick={props.onLink}
          className={`${LINK} self-start`}
        >
          {props.linkLabel}
        </button>
      )}
    </li>
  );
};
