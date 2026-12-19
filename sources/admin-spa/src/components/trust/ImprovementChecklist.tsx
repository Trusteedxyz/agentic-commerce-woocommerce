import React from "react";
import type { useT } from "../../lib/i18n.js";

/** hecha · pendiente · «no hemos podido comprobarla» (neutra, no cuenta). */
export type ItemState = "done" | "pending" | "unknown";

export interface ChecklistItem {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly state: ItemState;
  readonly action:
    | { readonly label: string; readonly onClick: () => void; href?: never }
    | { readonly label: string; readonly href: string; onClick?: never }
    | null;
}

interface Props {
  readonly t: ReturnType<typeof useT>;
  readonly items: readonly ChecklistItem[];
  readonly reliabilitySignals:
    | {
        readonly fulfillmentOnTimeRate?: number | null;
        readonly disputeRate?: number | null;
      }
    | undefined;
  readonly activate: {
    readonly isPending: boolean;
    readonly error: string | null;
  };
}

/** «¿Qué hago para mejorar mi puntuación?»: lista «Ahora mismo» + factores automáticos. */
export const ImprovementChecklist = ({
  t,
  items: nowItems,
  reliabilitySignals,
  activate,
}: Props): React.ReactElement => {
  // La neutra («no comprobada») no cuenta ni como hecha ni como pendiente.
  const countable = nowItems.filter((i) => i.state !== "unknown");
  const doneCount = countable.filter((i) => i.state === "done").length;
  const totalCount = countable.length;
  const unknownCount = nowItems.length - totalCount;
  // «Todo en orden» exige que nada quede sin comprobar.
  const allDone = doneCount === totalCount && unknownCount === 0;
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-base font-semibold text-gray-900">
        {t.trustReceipts.checklistTitle}
      </h2>

      {/* Progreso */}
      <div
        className="mb-5 flex items-center gap-3 rounded-lg px-4 py-3"
        style={{
          background: allDone ? "#e3f5ec" : "#f6f6f7",
          border: `1px solid ${allDone ? "#95c9a8" : "#e4e5e7"}`,
        }}
      >
        <div>
          <span className="font-bold">
            {t.trustReceipts.checklistProgress
              .replace("{{done}}", String(doneCount))
              .replace("{{total}}", String(totalCount))}
          </span>
          {doneCount < totalCount && (
            <span className="ml-2 text-sm text-gray-500">
              {totalCount - doneCount > 1
                ? t.trustReceipts.checklistMissingMany.replace(
                    "{{count}}",
                    String(totalCount - doneCount)
                  )
                : t.trustReceipts.checklistMissingOne.replace(
                    "{{count}}",
                    String(totalCount - doneCount)
                  )}
            </span>
          )}
          {allDone && (
            <span className="ml-2 text-sm text-green-700">
              {t.trustReceipts.checklistAllDone}
            </span>
          )}
          {doneCount === totalCount && unknownCount > 0 && (
            <span className="ml-2 text-sm text-gray-500">
              {t.trustReceipts.checklistSomeUnchecked}
            </span>
          )}
        </div>
      </div>

      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-400">
        {t.trustReceipts.checklistNow}
      </p>

      <div className="space-y-4">
        {nowItems.map((item) => (
          <div key={item.id} className="flex items-start gap-3">
            <span className="mt-0.5 shrink-0 text-xl leading-none">
              {item.state === "done"
                ? "✅"
                : item.state === "pending"
                  ? "❌"
                  : "➖"}
            </span>
            <div className="flex-1">
              <p
                className="text-sm font-semibold"
                style={{
                  color: item.state === "done" ? "#1a7f4f" : "#202223",
                  textDecoration:
                    item.state === "done" ? "line-through" : "none",
                }}
              >
                {item.label}
              </p>
              {item.state !== "done" && (
                <>
                  <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                    {item.state === "unknown"
                      ? t.trustReceipts.checklistUnverified
                      : item.detail}
                  </p>
                  {item.state === "unknown" && (
                    <p className="mt-1 text-xs text-gray-400 leading-relaxed">
                      {t.trustReceipts.checklistUnverifiedHint}
                    </p>
                  )}
                  {item.action &&
                    ("href" in item.action && item.action.href ? (
                      <a
                        href={item.action.href}
                        className="mt-2 inline-block rounded border border-blue-500 px-3 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                      >
                        {item.action.label} →
                      </a>
                    ) : (
                      <>
                        <button
                          onClick={
                            (item.action as { onClick: () => void }).onClick
                          }
                          disabled={activate.isPending}
                          className="mt-2 inline-block rounded border border-blue-500 px-3 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 disabled:opacity-60"
                        >
                          {activate.isPending
                            ? t.common.loading
                            : `${item.action.label} →`}
                        </button>
                        {activate.error !== null && (
                          <p className="mt-2 text-xs text-red-600" role="alert">
                            {activate.error}
                          </p>
                        )}
                      </>
                    ))}
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <p className="mb-3 mt-6 text-xs font-bold uppercase tracking-wide text-gray-400">
        {t.trustReceipts.checklistAutoTitle}
      </p>
      {(() => {
        // Bind the auto-measured factors to their REAL state. A factor is
        // "pending" (⏳) only when its signal is null; once measured it shows
        // ✅ + the actual rate, since it already feeds merchantReliabilityBase.
        const fulfillmentRate =
          reliabilitySignals?.fulfillmentOnTimeRate ?? null;
        const disputeRate = reliabilitySignals?.disputeRate ?? null;
        const autoFactors = [
          {
            id: "fulfillment",
            label: t.trustReceipts.checklistFulfillment,
            detail: t.trustReceipts.checklistFulfillmentDetail,
            measured: fulfillmentRate != null,
            value:
              fulfillmentRate != null
                ? `${Math.round(fulfillmentRate * 100)}%`
                : null,
          },
          {
            id: "disputes",
            label: t.trustReceipts.checklistDisputes,
            detail: t.trustReceipts.checklistDisputesDetail,
            measured: disputeRate != null,
            value:
              disputeRate != null ? `${(disputeRate * 100).toFixed(1)}%` : null,
          },
        ];
        const anyMeasured = autoFactors.some((f) => f.measured);
        return (
          <>
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-500">
              {anyMeasured
                ? t.trustReceipts.checklistAutoActiveNote
                : t.trustReceipts.checklistAutoNote}
            </div>
            {autoFactors.map((item) => (
              <div
                key={item.id}
                className={`mt-3 flex items-start gap-3${item.measured ? "" : " opacity-55"}`}
              >
                <span className="shrink-0 text-xl leading-none">
                  {item.measured ? "✅" : "⏳"}
                </span>
                <div>
                  <p
                    className={`text-sm font-semibold ${item.measured ? "text-gray-700" : "text-gray-500"}`}
                  >
                    {item.label}
                    {item.value != null && (
                      <span className="ml-2 font-normal text-emerald-600">
                        {item.value}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-gray-400">{item.detail}</p>
                </div>
              </div>
            ))}
          </>
        );
      })()}
    </div>
  );
};
