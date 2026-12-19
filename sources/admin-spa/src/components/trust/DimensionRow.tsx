import React from "react";
import type { useT } from "../../lib/i18n.js";

// ── Sub-señal ─────────────────────────────────────────────────────────────────

const SubSignalRow = ({
  name,
  value,
  weight,
  dataQuality,
  t,
}: {
  name: string;
  value: number | null;
  weight: number;
  dataQuality?: string;
  t: ReturnType<typeof useT>;
}): React.ReactElement => {
  const subDim = t.trustReceipts.subDim as Record<string, string>;
  const label = subDim[name] ?? name.replace(/_/g, " ");
  const noData = dataQuality === "not_applicable" || value == null;
  const pct = noData ? null : Math.min(100, Math.max(0, value));
  const emoji = noData
    ? "⏳"
    : (pct ?? 0) >= 80
      ? "✅"
      : (pct ?? 0) >= 50
        ? "🟡"
        : "🔴";
  const color = noData
    ? "#8c9196"
    : (pct ?? 0) >= 80
      ? "#1a7f4f"
      : (pct ?? 0) >= 50
        ? "#b27400"
        : "#c0392b";

  return (
    <div className="flex items-center gap-2 border-b border-gray-50 py-1 text-xs">
      <span className="shrink-0 text-sm">{emoji}</span>
      <span className="flex-1 text-gray-600">{label}</span>
      <span className="shrink-0 text-gray-400">
        {t.trustReceipts.weightLabel.replace(
          "{{pct}}",
          String(Math.round(weight * 100))
        )}
      </span>
      <span
        className="min-w-[52px] shrink-0 text-right font-bold"
        style={{ color }}
      >
        {noData ? t.trustReceipts.noDataLabel : `${pct}/100`}
      </span>
    </div>
  );
};

// ── Dimensión ─────────────────────────────────────────────────────────────────

export const DimensionRow = ({
  name,
  dim,
  confidenceLevel,
  t,
}: {
  name: string;
  dim: {
    value: number | null;
    weight: number;
    recommendations: string[];
    dataQuality?: string;
    subcomponents?: Record<
      string,
      { value: number | null; weight: number; dataQuality?: string }
    >;
  };
  confidenceLevel: string;
  t: ReturnType<typeof useT>;
}): React.ReactElement => {
  const DIM_LABEL: Record<string, string> = {
    merchantReliabilityBase: t.trustReceipts.dimMerchantReliability,
    agenticReadiness: t.trustReceipts.dimAgenticReadiness,
    agenticEvidence: t.trustReceipts.dimAgenticEvidence,
  };

  const DIM_UNLOCK_MSG: Record<string, Record<string, string>> = {
    merchantReliabilityBase: {
      cold_start: t.trustReceipts.unlockMerchantColdStart,
    },
    agenticEvidence: {
      cold_start: t.trustReceipts.unlockAgentColdStart,
      human_established: t.trustReceipts.unlockAgentHuman,
    },
  };

  const notApplicable = dim.dataQuality === "not_applicable";
  const pct = notApplicable ? 0 : Math.min(100, Math.max(0, dim.value ?? 0));
  const label = DIM_LABEL[name] ?? name.replace(/_/g, " ");
  const barColor = pct >= 80 ? "#007f5f" : pct >= 50 ? "#ffc453" : "#d72c0d";
  const subEntries = dim.subcomponents ? Object.entries(dim.subcomponents) : [];
  const unlockMsg =
    DIM_UNLOCK_MSG[name]?.[confidenceLevel] ??
    t.trustReceipts.unlockAreaDefault;

  return (
    <div className="mb-5 border-b border-gray-100 pb-5 last:border-0 last:mb-0 last:pb-0">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold">{label}</span>
        <div className="flex items-center gap-2">
          {!notApplicable && (
            <span className="text-xs text-gray-400">
              {t.trustReceipts.weightLabel.replace(
                "{{pct}}",
                String(Math.round(dim.weight * 100))
              )}
            </span>
          )}
          <span
            className="text-sm font-bold"
            style={{
              color: notApplicable
                ? "#8c9196"
                : pct >= 80
                  ? "#1a7f4f"
                  : pct >= 50
                    ? "#b27400"
                    : "#c0392b",
            }}
          >
            {notApplicable ? t.trustReceipts.notApplicable : `${pct}/100`}
          </span>
        </div>
      </div>

      {notApplicable ? (
        <div>
          <div className="mb-2 rounded border border-dashed border-gray-300 bg-gray-50 px-3 py-2 text-xs text-gray-500">
            {unlockMsg}
          </div>
          {subEntries.length > 0 && (
            <div className="rounded border border-gray-200 bg-gray-50 px-3 py-2 opacity-50">
              <div className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-400">
                {t.trustReceipts.countWillActivate}
              </div>
              {subEntries.map(([sname, sub]) => (
                <SubSignalRow
                  key={sname}
                  name={sname}
                  value={null}
                  weight={sub.weight}
                  dataQuality="not_applicable"
                  t={t}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="mb-2 h-2 overflow-hidden rounded bg-gray-200">
            <div
              className="h-full transition-all"
              style={{ width: `${pct}%`, background: barColor }}
            />
          </div>
          {dim.recommendations.length > 0 && (
            <div
              className="mb-2 rounded px-3 py-2 text-xs text-gray-700"
              style={{
                background:
                  pct < 50 ? "#fff4f4" : pct < 75 ? "#fff8e1" : "#f6f6f7",
              }}
            >
              {t.trustReceipts.recText[
                dim.recommendations[0].replace(/^rec\./, "")
              ] ?? dim.recommendations[0]}
            </div>
          )}
          {subEntries.length > 0 && (
            <div className="rounded border border-gray-200 bg-gray-50 px-3 py-2">
              <div className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-400">
                {t.trustReceipts.measuredNow}
              </div>
              {subEntries.map(([sname, sub]) => (
                <SubSignalRow
                  key={sname}
                  name={sname}
                  value={sub.value}
                  weight={sub.weight}
                  dataQuality={sub.dataQuality}
                  t={t}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
