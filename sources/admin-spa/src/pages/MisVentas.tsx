import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  Suspense,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { MerchantOrdersListResponseSchema } from "@agenticmcpstores/merchant-contracts";
import { z } from "zod";
import { apiClient } from "../lib/apiClient.js";
import { useT, useLocale } from "../lib/i18n.js";
import { formatUtcDateTime } from "../lib/dateFormat.js";
import { buyerCell, channelCell, totalCell } from "../lib/orderCells.js";
import { TrustReceiptSchema } from "@agenticmcpstores/merchant-contracts";
import { PendingApprovals } from "../components/aprobaciones/PendingApprovals.js";
import { usePendingApprovalsCount } from "../components/aprobaciones/hooks.js";
import { fill } from "../components/inicio/format.js";
import { BuyerApprovalsCard } from "../components/aprobaciones/BuyerApprovalsCard.js";
import { OperationDossier } from "../components/expediente/OperationDossier.js";

type OrdersResponse = z.infer<typeof MerchantOrdersListResponseSchema>;
type TrustReceipt = z.infer<typeof TrustReceiptSchema>;
type Tab = "orders" | "approvals" | "receipts" | "keys" | "audit";

const TrustReceiptsList = React.lazy(
  () => import("./trust/TrustReceiptsList.js")
);
const TrustReceiptDetail = React.lazy(
  () => import("./trust/TrustReceiptDetail.js")
);
const TrustKeys = React.lazy(() => import("./trust/TrustKeys.js"));
const TrustAuditLog = React.lazy(() => import("./trust/TrustAuditLog.js"));

const HASH_TO_TAB: Record<string, Tab> = {
  "#aprobaciones": "approvals",
  "#ventas-ia": "receipts",
  "#claves": "keys",
  "#auditoria": "audit",
};
const TAB_TO_HASH: Record<Tab, string> = {
  orders: "",
  approvals: "#aprobaciones",
  receipts: "#ventas-ia",
  keys: "#claves",
  audit: "#auditoria",
};
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * `#ventas-ia/<id>` abre Ventas IA y, además, ese recibo (lo usa «Ver recibo»
 * de Inicio). Sin id es el hash de pestaña de siempre.
 */
export const parseHash = (
  hash: string
): { readonly tab: Tab; readonly receiptId: string | null } => {
  const [base, rawId] = hash.split("/", 2);
  // `receiptId` es un UUID (`TrustReceipt.id`); cualquier otra cosa se ignora.
  let id: string | null = null;
  try {
    const decoded = rawId ? decodeURIComponent(rawId) : null;
    id = decoded !== null && UUID_RE.test(decoded) ? decoded : null;
  } catch {
    id = null;
  }
  const tab = HASH_TO_TAB[base ?? ""] ?? "orders";
  return { tab, receiptId: tab === "receipts" ? id : null };
};
const resolveTab = (hash: string): Tab => parseHash(hash).tab;

const PLATFORM_CLASSES: Record<string, string> = {
  SHOPIFY: "bg-blue-100 text-blue-700",
  WOO: "bg-orange-100 text-orange-700",
  ACP: "bg-purple-100 text-purple-700",
};
const STATUS_CLASSES: Record<string, string> = {
  paid: "bg-green-100 text-green-700",
  fulfilled: "bg-teal-100 text-teal-700",
  cancelled: "bg-red-100 text-red-700",
  created: "bg-gray-100 text-gray-600",
  updated: "bg-gray-100 text-gray-600",
  refunded: "bg-yellow-100 text-yellow-700",
};

const Badge = ({
  label,
  classes,
}: {
  label: string;
  classes: string;
}): React.ReactElement => (
  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${classes}`}>
    {label}
  </span>
);

const RowSkeleton = ({ cols }: { cols: number }): React.ReactElement => (
  <tr>
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <div className="h-4 animate-pulse rounded bg-gray-100" />
      </td>
    ))}
  </tr>
);

const TabBar = ({
  active,
  onChange,
  tabs,
  ariaLabel,
}: {
  active: Tab;
  onChange: (tab: Tab) => void;
  tabs: { id: Tab; label: string }[];
  ariaLabel: string;
}): React.ReactElement => (
  <nav
    className="flex border-b border-gray-200"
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

const buildOrdersUrl = (cursor: string | null): string => {
  const params = new URLSearchParams({ limit: "25" });
  if (cursor !== null) params.set("cursor", cursor);
  return `/v1/embed/merchant/orders?${params.toString()}`;
};

const OrdersTab = ({
  onOpenReceipt,
  onOpenDossier,
}: {
  onOpenReceipt: (receiptId: string) => void;
  onOpenDossier: (operationId: string, trigger: HTMLElement) => void;
}): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const [orderCursor, setOrderCursor] = useState<string | null>(null);
  const [accOrders, setAccOrders] = useState<OrdersResponse["items"]>([]);

  const STATUS_LABEL: Record<string, string> = {
    created: t.misVentas.statusCreated,
    updated: t.misVentas.statusUpdated,
    paid: t.misVentas.statusPaid,
    fulfilled: t.misVentas.statusFulfilled,
    cancelled: t.misVentas.statusCancelled,
    refunded: t.misVentas.statusRefunded,
  };

  const ordersUrl = buildOrdersUrl(orderCursor);
  const ordersQuery = useQuery<OrdersResponse>({
    queryKey: ["mis-ventas-orders", orderCursor],
    queryFn: (): Promise<OrdersResponse> =>
      apiClient.get(
        ordersUrl,
        MerchantOrdersListResponseSchema
      ) as Promise<OrdersResponse>,
    placeholderData: (prev: OrdersResponse | undefined) => prev,
  });

  React.useEffect(() => {
    if (ordersQuery.data?.items) {
      if (orderCursor === null) {
        setAccOrders(ordersQuery.data.items);
      } else {
        setAccOrders((prev) => {
          const ids = new Set(prev.map((o) => o.id));
          return [
            ...prev,
            ...(ordersQuery.data?.items ?? []).filter((o) => !ids.has(o.id)),
          ];
        });
      }
    }
  }, [ordersQuery.data, orderCursor]);

  const displayOrders =
    accOrders.length > 0 ? accOrders : (ordersQuery.data?.items ?? []);

  return (
    <div className="p-6">
      <p className="mb-4 text-sm text-gray-500">
        {t.misVentas.ordersSectionDesc}
      </p>

      {ordersQuery.isError && (
        <div
          className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {t.misVentas.ordersErrorLoading}{" "}
          {ordersQuery.error instanceof Error
            ? ordersQuery.error.message
            : t.common.errorUnknown}
        </div>
      )}

      {!ordersQuery.isError &&
      displayOrders.length === 0 &&
      !ordersQuery.isLoading ? (
        <div className="flex items-center gap-4">
          <div>
            <p className="font-semibold text-gray-800">
              {t.misVentas.ordersEmpty}
            </p>
            <p className="text-sm text-gray-500">
              {t.misVentas.ordersEmptyDesc}
            </p>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table
            className="min-w-full text-sm"
            aria-label={t.misVentas.ordersTableLabel}
          >
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">{t.misVentas.colOrderNumber}</th>
                <th className="px-4 py-3">{t.misVentas.colStore}</th>
                <th className="px-4 py-3">{t.misVentas.colStatus}</th>
                <th className="px-4 py-3">{t.misVentas.colTotal}</th>
                <th className="px-4 py-3">{t.misVentas.colBuyer}</th>
                <th className="px-4 py-3">{t.misVentas.colDate}</th>
                <th className="px-4 py-3">
                  <span className="sr-only">{t.expediente.openLink}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {ordersQuery.isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <RowSkeleton key={i} cols={7} />
                ))}
              {displayOrders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-gray-400">
                    {/* Con recibo, el número abre el Trust Receipt firmado de
                        la compra (el mismo detalle que «Ventas IA»). */}
                    {order.receiptId ? (
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(order.receiptId as string)}
                        title={t.misVentas.openReceipt}
                        className="font-mono text-blue-600 underline hover:text-blue-800"
                      >
                        #{order.externalOrderId}
                      </button>
                    ) : (
                      <>#{order.externalOrderId}</>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      label={channelCell(t.misVentas, order)}
                      classes={
                        PLATFORM_CLASSES[order.platform] ??
                        "bg-gray-100 text-gray-600"
                      }
                    />
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      label={STATUS_LABEL[order.status] ?? order.status}
                      classes={
                        STATUS_CLASSES[order.status] ??
                        "bg-gray-100 text-gray-600"
                      }
                    />
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-800">
                    {totalCell(t.misVentas, order)}
                  </td>
                  <td
                    className="px-4 py-3 text-xs text-gray-600"
                    title={buyerCell(t.misVentas, order).hint ?? undefined}
                  >
                    {buyerCell(t.misVentas, order).text}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {formatUtcDateTime(order.createdAt, locale)}
                  </td>
                  <td className="px-4 py-3">
                    {/* Solo si el servidor mandó `operationId` (expediente
                        activado): sin él no hay enlace ni petición. */}
                    {order.operationId ? (
                      <button
                        type="button"
                        onClick={(e) =>
                          onOpenDossier(
                            order.operationId as string,
                            e.currentTarget
                          )
                        }
                        aria-label={fill(t.expediente.openLinkFor, {
                          order: `#${order.externalOrderId}`,
                        })}
                        title={t.expediente.openLinkTitle}
                        className="text-xs text-blue-600 underline hover:text-blue-800"
                      >
                        {t.expediente.openLink}
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {ordersQuery.data?.nextCursor && (
        <div className="mt-4 text-center">
          <button
            onClick={() => setOrderCursor(ordersQuery.data?.nextCursor ?? null)}
            disabled={ordersQuery.isFetching}
            className="text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50"
          >
            {ordersQuery.isFetching
              ? t.common.loadingMore
              : t.misVentas.loadMoreOrders}
          </button>
        </div>
      )}
    </div>
  );
};

const MisVentas = (): React.ReactElement => {
  const t = useT();
  const [activeTab, setActiveTab] = useState<Tab>(
    resolveTab(window.location.hash)
  );
  const [selectedReceipt, setSelectedReceipt] = useState<TrustReceipt | null>(
    null
  );
  const [receiptError, setReceiptError] = useState<string | null>(null);
  // Un recibo abierto por enlace (Inicio) que no es una venta vive en la lista
  // de actividad: se despliega para que el panel no quede sobre una lista de
  // ventas vacía sin contexto.
  const [activityOpen, setActivityOpen] = useState(false);
  const [dossierId, setDossierId] = useState<string | null>(null);
  const dossierTrigger = useRef<HTMLElement | null>(null);
  // Al volver, el foco regresa al botón que abrió el expediente.
  useEffect(() => {
    if (dossierId === null) dossierTrigger.current?.focus();
  }, [dossierId]);

  // Desde «Mis pedidos»: el número de pedido abre su recibo firmado. La ruta
  // está acotada al comercio de la sesión.
  const openReceipt = useCallback(async (receiptId: string): Promise<void> => {
    setReceiptError(null);
    try {
      const receipt = (await apiClient.get(
        `/v1/embed/trust/receipts/${encodeURIComponent(receiptId)}`,
        TrustReceiptSchema
      )) as TrustReceipt;
      setSelectedReceipt(receipt);
      if (receipt.orderLinked === false) setActivityOpen(true);
    } catch (err) {
      setReceiptError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  // 2026-10-11 — compras de agentes que esperan tu aprobación (R043…).
  const pendientes = usePendingApprovalsCount().data?.count ?? 0;
  const TABS: { id: Tab; label: string }[] = [
    { id: "orders", label: t.misVentas.tabOrders },
    {
      id: "approvals",
      label:
        pendientes > 0
          ? `${t.misVentas.tabApprovals} (${pendientes})`
          : t.misVentas.tabApprovals,
    },
    { id: "receipts", label: t.misVentas.tabReceipts },
    { id: "keys", label: t.misVentas.tabKeys },
    { id: "audit", label: t.misVentas.tabAudit },
  ];

  useEffect(() => {
    // Llegada con `#ventas-ia/<id>` (Inicio › «Ver recibo»): abre ese recibo.
    const initial = parseHash(window.location.hash).receiptId;
    if (initial !== null) void openReceipt(initial);
    const handleHashChange = (): void => {
      const next = parseHash(window.location.hash);
      setActiveTab(next.tab);
      if (next.receiptId !== null) void openReceipt(next.receiptId);
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [openReceipt]);

  const handleTabChange = useCallback((tab: Tab): void => {
    setActiveTab(tab);
    setReceiptError(null);
    setDossierId(null);
    const hash = TAB_TO_HASH[tab];
    window.history.replaceState(
      null,
      "",
      hash === "" ? window.location.pathname : hash
    );
    setSelectedReceipt(null);
  }, []);

  return (
    <div className="max-w-5xl">
      <div className="mb-0 px-6 pt-6">
        <h1 className="text-xl font-semibold text-gray-900">
          {t.misVentas.title}
        </h1>
      </div>

      <TabBar
        active={activeTab}
        onChange={handleTabChange}
        tabs={TABS}
        ariaLabel={t.misVentas.tabsAriaLabel}
      />

      {receiptError !== null && (
        <div
          className="mx-6 mt-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {t.misVentas.receiptLoadError} {receiptError}
        </div>
      )}

      <Suspense
        fallback={
          <div className="p-6 text-sm text-gray-500">
            {t.trustCenter.loading}
          </div>
        }
      >
        {activeTab === "orders" && dossierId !== null && (
          <OperationDossier
            operationId={dossierId}
            onBack={() => setDossierId(null)}
          />
        )}
        {/* OrdersTab sigue montado (oculto) mientras se ve el expediente:
            «Volver» conserva las páginas ya cargadas. */}
        {activeTab === "orders" && (
          <div hidden={dossierId !== null}>
            <BuyerApprovalsCard />
            <OrdersTab
              onOpenReceipt={(id) => void openReceipt(id)}
              onOpenDossier={(id, trigger) => {
                dossierTrigger.current = trigger;
                setDossierId(id);
              }}
            />
          </div>
        )}
        {activeTab === "approvals" && <PendingApprovals />}
        {activeTab === "receipts" && (
          <>
            <TrustReceiptsList kind="sales" onSelect={setSelectedReceipt} />
            <details
              className="mx-6 mb-6 max-w-4xl"
              open={activityOpen}
              onToggle={(e) => setActivityOpen(e.currentTarget.open)}
            >
              <summary className="cursor-pointer text-sm font-semibold text-gray-900">
                {t.trustReceiptsList.activitySummary}
              </summary>
              <p className="mt-2 text-sm text-gray-600">
                {t.trustReceiptsList.activityHint}
              </p>
              <TrustReceiptsList
                kind="activity"
                showIntro={false}
                onSelect={setSelectedReceipt}
              />
            </details>
          </>
        )}
        {activeTab === "keys" && <TrustKeys />}
        {activeTab === "audit" && <TrustAuditLog />}
      </Suspense>

      {selectedReceipt !== null && (
        <Suspense fallback={null}>
          <TrustReceiptDetail
            receipt={selectedReceipt}
            onClose={() => setSelectedReceipt(null)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default MisVentas;
