import React from "react";
import { useT, useLocale } from "../../lib/i18n.js";
import { navigate } from "../../lib/navigate.js";
import { fill, formatUtc } from "./format.js";
import { KpiCard, KpiDetail } from "./KpiCard.js";
import { deriveView } from "./queryState.js";
import { useOverview } from "./hooks.js";

/** ¿Mis ventas quedan firmadas? Fuente: `keysStatus` del overview (null = sin clave). */
export const ProtectionKpi = (): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const q = useOverview();
  const view = deriveView(q);
  const keys = q.data?.keysStatus ?? null;
  const graceCount = keys?.retiredGraceKids.length ?? 0;

  return (
    <KpiCard
      testId="protection"
      name={t.inicio.protectionName}
      question={t.inicio.protectionQuestion}
      state={view.state}
      tone={keys !== null ? "ok" : "attention"}
      statusLabel={
        keys !== null ? t.inicio.protectionActive : t.inicio.protectionInactive
      }
      delayedNote={
        view.delayed
          ? fill(t.inicio.kpiDelayed, {
              date: formatUtc(new Date(q.dataUpdatedAt).toISOString(), locale),
            })
          : null
      }
      onRetry={() => void q.refetch()}
      linkLabel={t.inicio.protectionLink}
      onLink={() => navigate("seguridad")}
    >
      {keys !== null ? (
        <>
          <KpiDetail>
            {fill(t.inicio.protectionActiveDetail, { kid: keys.activeKid })}
          </KpiDetail>
          {graceCount > 0 && (
            <KpiDetail>
              {fill(
                graceCount === 1
                  ? t.inicio.protectionGraceDetail
                  : t.inicio.protectionGraceDetailMany,
                { count: graceCount }
              )}
            </KpiDetail>
          )}
        </>
      ) : (
        <KpiDetail>{t.inicio.protectionInactiveDetail}</KpiDetail>
      )}
    </KpiCard>
  );
};
