import React from "react";
import { useT, useLocale } from "../../lib/i18n.js";
import { fill, formatUtc, relativeAge } from "./format.js";
import { deriveView } from "./queryState.js";
import { useOverview } from "./hooks.js";

/** Contexto y frescura: de cuándo son los datos del resumen. */
export const InicioHeader = (): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const q = useOverview();
  const view = deriveView(q);
  const computedAt = q.data?.computedAt ?? null;
  const age =
    computedAt !== null ? relativeAge(computedAt, Date.now(), locale) : null;

  let freshness = t.inicio.freshnessUnknown;
  if (view.delayed && computedAt !== null) {
    freshness = fill(t.inicio.freshnessDelayed, {
      date: formatUtc(computedAt, locale),
    });
  } else if (computedAt !== null && age !== null) {
    freshness = fill(t.inicio.freshness, {
      age,
      date: formatUtc(computedAt, locale),
    });
  }

  return (
    <header className="space-y-1">
      <h1 className="text-xl font-semibold text-gray-900">{t.inicio.title}</h1>
      <p className="text-sm text-gray-700">{t.inicio.subtitle}</p>
      <p
        className={`text-xs ${view.delayed ? "text-amber-800" : "text-gray-700"}`}
        data-testid="freshness"
      >
        {freshness}
      </p>
    </header>
  );
};
