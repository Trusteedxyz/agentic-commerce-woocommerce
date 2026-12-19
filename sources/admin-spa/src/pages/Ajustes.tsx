import React, { Suspense } from "react";
import { useT } from "../lib/i18n.js";
import { useAgencyLinks } from "../components/agencias/hooks.js";
import { TabbedPage } from "../components/TabbedPage.js";

type AjustesTab = "general" | "checkout" | "cert-nlweb" | "agencias";

const Settings = React.lazy(() => import("./Settings.js"));
const MerchantCheckoutConfig = React.lazy(
  () => import("./merchant/MerchantCheckoutConfig.js")
);
const MerchantCertNlwebWebmcp = React.lazy(
  () => import("./merchant/MerchantCertNlwebWebmcp.js")
);

const AgencyLinks = React.lazy(
  () => import("../components/agencias/AgencyLinks.js")
);

/**
 * Ajustes — página padre. «Checkout» y «Certificación y WebMCP» son lo único
 * propio que le quedaba a Merchant Center (el resto duplicaba otras pantallas).
 */
const Ajustes = ({
  initialTab,
}: {
  readonly initialTab?: string;
}): React.ReactElement => {
  const t = useT();
  // La pestaña existe solo si la API la sirve (bandera encendida); un 404 o un fallo la oculta.
  const agencias = useAgencyLinks();
  const tabs = [
    { id: "general", label: t.ajustes.tabGeneral },
    { id: "checkout", label: t.ajustes.tabCheckout },
    { id: "cert-nlweb", label: t.ajustes.tabCertWebmcp },
    ...(agencias.isSuccess
      ? [{ id: "agencias" as const, label: t.ajustes.tabAgencias }]
      : []),
  ] as const satisfies readonly { id: AjustesTab; label: string }[];

  return (
    <TabbedPage
      title={t.menu.ajustes}
      ariaLabel={t.ajustes.tabsAriaLabel}
      idPrefix="ajustes"
      tabs={tabs}
      {...(initialTab !== undefined ? { initialTab } : {})}
      render={(tab) => (
        <Suspense
          fallback={
            <div className="p-6 text-sm text-gray-700">{t.ajustes.loading}</div>
          }
        >
          {tab === "general" && <Settings />}
          {tab === "checkout" && <MerchantCheckoutConfig />}
          {tab === "cert-nlweb" && <MerchantCertNlwebWebmcp />}
          {tab === "agencias" && <AgencyLinks />}
        </Suspense>
      )}
    />
  );
};

export default Ajustes;
