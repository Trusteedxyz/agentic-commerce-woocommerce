import React, { useState, useEffect, useCallback, Suspense } from "react";
import ShopSwitcher from "./merchant/ShopSwitcher.js";
import { useT } from "../lib/i18n.js";

type MerchantTab = "orders" | "payments" | "agents" | "checkout" | "cert-nlweb";

const MerchantOrders = React.lazy(() => import("./merchant/MerchantOrders.js"));
const MerchantPaymentMethods = React.lazy(
  () => import("./merchant/MerchantPaymentMethods.js")
);
const MerchantAgentsPanel = React.lazy(
  () => import("./merchant/MerchantAgentsPanel.js")
);
const MerchantCheckoutConfig = React.lazy(
  () => import("./merchant/MerchantCheckoutConfig.js")
);
const MerchantCertNlwebWebmcp = React.lazy(
  () => import("./merchant/MerchantCertNlwebWebmcp.js")
);

const HASH_TO_TAB: Record<string, MerchantTab> = {
  "#orders": "orders",
  "#payments": "payments",
  "#agents": "agents",
  "#checkout": "checkout",
  "#cert-nlweb": "cert-nlweb",
};

const TAB_TO_HASH: Record<MerchantTab, string> = {
  orders: "#orders",
  payments: "#payments",
  agents: "#agents",
  checkout: "#checkout",
  "cert-nlweb": "#cert-nlweb",
};

const resolveTab = (hash: string): MerchantTab => HASH_TO_TAB[hash] ?? "orders";

const TabBar = ({
  active,
  onChange,
  tabs,
  ariaLabel,
}: {
  active: MerchantTab;
  onChange: (tab: MerchantTab) => void;
  tabs: { id: MerchantTab; label: string }[];
  ariaLabel: string;
}): React.ReactElement => (
  <nav
    className="flex flex-wrap border-b border-gray-200"
    role="tablist"
    aria-label={ariaLabel}
  >
    {tabs.map((tab) => (
      <button
        key={tab.id}
        role="tab"
        aria-selected={active === tab.id}
        onClick={() => onChange(tab.id)}
        className={`px-5 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500 ${
          active === tab.id
            ? "border-b-2 border-blue-600 text-blue-700"
            : "text-gray-500 hover:text-gray-700"
        }`}
      >
        {tab.label}
      </button>
    ))}
  </nav>
);

const PageFallback = ({ loading }: { loading: string }): React.ReactElement => (
  <div className="p-6 text-sm text-gray-500">{loading}</div>
);

const MerchantCenter = (): React.ReactElement => {
  const t = useT();
  const [activeTab, setActiveTab] = useState<MerchantTab>(
    resolveTab(window.location.hash)
  );
  const [activeShopId, setActiveShopId] = useState<number | undefined>(
    undefined
  );

  const TABS: { id: MerchantTab; label: string }[] = [
    { id: "orders", label: t.merchantCenter.tabOrders },
    { id: "payments", label: t.merchantCenter.tabPayments },
    { id: "agents", label: t.merchantCenter.tabAgents },
    { id: "checkout", label: t.merchantCenter.tabCheckout },
    { id: "cert-nlweb", label: t.merchantCenter.tabCertNlweb },
  ];

  useEffect(() => {
    const handleHashChange = (): void => {
      setActiveTab(resolveTab(window.location.hash));
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const handleTabChange = useCallback((tab: MerchantTab): void => {
    setActiveTab(tab);
    window.history.replaceState(null, "", TAB_TO_HASH[tab]);
  }, []);

  const handleShopChange = useCallback((idShop: number): void => {
    setActiveShopId(idShop);
  }, []);

  return (
    <div className="max-w-5xl">
      <div className="mb-2 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-900">
          {t.merchantCenter.title}
        </h1>
        <ShopSwitcher onShopChange={handleShopChange} />
      </div>
      {activeShopId !== undefined && (
        <div className="mb-2 rounded bg-blue-50 px-3 py-1.5 text-xs text-blue-700">
          {t.merchantCenter.showingStore.replace(
            "{{id}}",
            String(activeShopId)
          )}
        </div>
      )}
      <TabBar
        active={activeTab}
        onChange={handleTabChange}
        tabs={TABS}
        ariaLabel={t.merchantCenter.tabsAriaLabel}
      />

      <Suspense fallback={<PageFallback loading={t.merchantCenter.loading} />}>
        {activeTab === "orders" && <MerchantOrders />}
        {activeTab === "payments" && <MerchantPaymentMethods />}
        {activeTab === "agents" && <MerchantAgentsPanel />}
        {activeTab === "checkout" && <MerchantCheckoutConfig />}
        {activeTab === "cert-nlweb" && <MerchantCertNlwebWebmcp />}
      </Suspense>
    </div>
  );
};

export default MerchantCenter;
