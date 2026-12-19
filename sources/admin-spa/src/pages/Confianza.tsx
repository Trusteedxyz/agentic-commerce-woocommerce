import React, { Suspense } from "react";
import { useT } from "../lib/i18n.js";
import { TabbedPage } from "../components/TabbedPage.js";

type ConfianzaTab = "resumen" | "preparacion" | "seguridad";

const TrustCenter = React.lazy(() => import("./TrustCenter.js"));
const AgentReadiness = React.lazy(() => import("./AgentReadiness.js"));
const Seguridad = React.lazy(() => import("./Seguridad.js"));

/**
 * Confianza — página padre. Cada pestaña reutiliza la pantalla que ya existía
 * (los ids de sección `trust-center`, `agent-readiness` y `seguridad` siguen
 * resolviendo, ahora hacia aquí).
 */
const Confianza = ({
  initialTab,
}: {
  readonly initialTab?: string;
}): React.ReactElement => {
  const t = useT();
  const tabs = [
    { id: "resumen", label: t.confianza.tabResumen },
    { id: "preparacion", label: t.confianza.tabPreparacion },
    { id: "seguridad", label: t.confianza.tabSeguridad },
  ] as const satisfies readonly { id: ConfianzaTab; label: string }[];

  return (
    <TabbedPage
      title={t.menu.confianza}
      ariaLabel={t.confianza.tabsAriaLabel}
      idPrefix="confianza"
      tabs={tabs}
      {...(initialTab !== undefined ? { initialTab } : {})}
      render={(tab) => (
        <Suspense
          fallback={
            <div className="p-6 text-sm text-gray-700">
              {t.confianza.loading}
            </div>
          }
        >
          {tab === "resumen" && <TrustCenter />}
          {tab === "preparacion" && <AgentReadiness />}
          {tab === "seguridad" && <Seguridad />}
        </Suspense>
      )}
    />
  );
};

export default Confianza;
