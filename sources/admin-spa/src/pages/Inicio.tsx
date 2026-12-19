import React from "react";
import { useT } from "../lib/i18n.js";
import { navigate } from "../lib/navigate.js";
import { AgentSalesKpi } from "../components/inicio/AgentSalesKpi.js";
import { AgentsKpi } from "../components/inicio/AgentsKpi.js";
import { AttentionBlock } from "../components/inicio/AttentionBlock.js";
import { InicioHeader } from "../components/inicio/InicioHeader.js";
import { ProtectionKpi } from "../components/inicio/ProtectionKpi.js";
import { SalesByAgent } from "../components/inicio/SalesByAgent.js";
import { RecentSales } from "../components/inicio/RecentSales.js";
import { RuleBlocksKpi } from "../components/inicio/RuleBlocksKpi.js";
import { TrustScoreKpi } from "../components/inicio/TrustScoreKpi.js";
import { LINK } from "../components/inicio/ui.js";

/**
 * Inicio — vista operacional: «¿tengo que hacer algo hoy en mi tienda?».
 * Contexto → Estado → Excepción → Indicadores → Actividad.
 *
 * Cada indicador tiene su propia consulta y sus propios estados: que uno falle
 * no tumba a los demás. Sin porcentajes ni tendencias (población pequeña) y sin
 * resumir agent readiness: solo se enlaza a Confianza.
 */
const Inicio = (): React.ReactElement => {
  const t = useT();
  return (
    <div className="max-w-6xl space-y-6 p-6">
      <InicioHeader />
      <AttentionBlock />
      <section aria-labelledby="inicio-kpis" className="space-y-2">
        <h2 id="inicio-kpis" className="sr-only">
          {t.inicio.kpisTitle}
        </h2>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-3">
          <ProtectionKpi />
          <TrustScoreKpi />
          <AgentSalesKpi />
          <RuleBlocksKpi />
          <AgentsKpi />
        </ul>
        <button
          type="button"
          onClick={() => navigate("agent-readiness")}
          className={LINK}
        >
          {t.inicio.readinessLink}
        </button>
      </section>
      <SalesByAgent />
      <RecentSales />
    </div>
  );
};

export default Inicio;
