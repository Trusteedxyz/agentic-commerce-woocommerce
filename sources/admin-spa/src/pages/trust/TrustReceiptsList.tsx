/**
 * TrustReceiptsList — paginated, filterable list of Trust Receipts.
 *
 * Calls GET /v1/embed/trust/receipts and supports:
 * - Filter by agentId, bucket, from/to dates
 * - Infinite scroll via "Cargar más" (cursor-based)
 * - Row click → onSelect callback
 * - Skeleton + error states
 */
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  TrustReceiptsListResponseSchema,
  TrustReceiptSchema,
} from "@agenticmcpstores/merchant-contracts";
import { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { useT, useLocale } from "../../lib/i18n.js";
import { formatUtcDateTime } from "../../lib/dateFormat.js";
import { safeHref } from "../../lib/safe-href.js";
import { AgentClientBadge } from "../../components/AgentClientBadge.js";
import {
  describeReceipt,
  type ReceiptAction,
  type ReceiptResult,
} from "../../lib/receiptDisplay.js";

type TrustReceipt = z.infer<typeof TrustReceiptSchema>;
type TrustReceiptsListResponse = z.infer<
  typeof TrustReceiptsListResponseSchema
>;

export type ReceiptKind = "sales" | "activity";

export interface TrustReceiptsListProps {
  onSelect: (r: TrustReceipt) => void;
  /**
   * `sales` = recibos de cierre de venta; `activity` = pasos intermedios del
   * recorrido (carrito, envío, resumen). Sin valor no filtra.
   */
  kind?: ReceiptKind;
  /** `false` oculta los textos introductorios (lista secundaria dentro de otra). */
  showIntro?: boolean;
}

type Bucket = "todos" | "discovery" | "customer" | "checkout";

const BUCKET_CLASSES: Record<string, string> = {
  discovery: "bg-blue-50 text-blue-700",
  customer: "bg-purple-50 text-purple-700",
  checkout: "bg-amber-50 text-amber-700",
  sale: "bg-green-50 text-green-700",
};

const RowSkeleton = (): React.ReactElement => (
  <tr>
    {Array.from({ length: 9 }).map((_, i) => (
      <td key={i} className="py-2 pr-4">
        <div className="h-4 animate-pulse rounded bg-gray-100" />
      </td>
    ))}
  </tr>
);

interface AppliedFilters {
  q: string;
  orderId: string;
  product: string;
  tool: string;
  bucket: Bucket;
  agentId: string;
  from: string;
  to: string;
}

const EMPTY_FILTERS: AppliedFilters = {
  q: "",
  orderId: "",
  product: "",
  tool: "",
  bucket: "todos",
  agentId: "",
  from: "",
  to: "",
};

const FilterOptionsSchema = z.object({
  tools: z.array(z.string()),
  buckets: z.array(z.string()),
  products: z.array(z.string()).default([]),
});

const buildUrl = (
  f: AppliedFilters,
  cursor: string | null,
  kind?: ReceiptKind
): string => {
  const params = new URLSearchParams();
  params.set("limit", "20");
  if (kind) params.set("kind", kind);
  if (f.q) params.set("q", f.q);
  if (f.orderId) params.set("orderId", f.orderId);
  if (f.product) params.set("product", f.product);
  if (f.tool) params.set("tool", f.tool);
  if (f.agentId) params.set("agentId", f.agentId);
  if (f.bucket !== "todos") params.set("bucket", f.bucket);
  // YYYY-MM-DD: el servidor abarca el día completo en "hasta".
  if (f.from) params.set("from", f.from);
  if (f.to) params.set("to", f.to);
  if (cursor) params.set("cursor", cursor);
  return `/v1/embed/trust/receipts?${params.toString()}`;
};

const RESULT_CLASSES: Record<ReceiptResult, string> = {
  orderConfirmed: "bg-green-50 text-green-700",
  success: "bg-green-50 text-green-700",
  noOrder: "bg-amber-50 text-amber-700",
  failure: "bg-red-50 text-red-700",
  unknown: "",
};

const ResultBadge = ({
  result,
}: {
  result: ReceiptResult;
}): React.ReactElement => {
  const t = useT();
  const labels: Record<ReceiptResult, string | null> = {
    orderConfirmed: t.trustReceiptsList.outcomeOrderConfirmed,
    noOrder: t.trustReceiptsList.outcomeNoOrder,
    success: t.trustReceiptsList.outcomeSuccess,
    failure: t.trustReceiptsList.outcomeFailure,
    unknown: null,
  };
  const label = labels[result];
  if (!label) {
    return (
      <span className="text-gray-400">
        {t.trustReceiptsList.outcomeUnknown}
      </span>
    );
  }
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${RESULT_CLASSES[result]}`}
    >
      {label}
    </span>
  );
};

const TrustReceiptsList = ({
  onSelect,
  kind,
  showIntro = true,
}: TrustReceiptsListProps): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const bucketLabel: Record<string, string> = {
    discovery: t.trustReceiptsList.bucketDiscovery,
    customer: t.trustReceiptsList.bucketCustomer,
    checkout: t.trustReceiptsList.bucketCheckout,
    sale: t.trustReceiptsList.typeSale,
  };
  const actionLabel: Record<Exclude<ReceiptAction, "tool">, string> = {
    saleCompleted: t.trustReceiptsList.actionSaleCompleted,
    sentToPayment: t.trustReceiptsList.actionSentToPayment,
    attemptFailed: t.trustReceiptsList.actionAttemptFailed,
  };

  const BucketBadge = ({ bucket }: { bucket: string }): React.ReactElement => (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${BUCKET_CLASSES[bucket] ?? "bg-gray-100 text-gray-700"}`}
    >
      {bucketLabel[bucket] ?? bucket}
    </span>
  );

  const [draft, setDraft] = useState<AppliedFilters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<AppliedFilters>(EMPTY_FILTERS);
  const [cursor, setCursor] = useState<string | null>(null);
  const [accumulated, setAccumulated] = useState<TrustReceipt[]>([]);

  const url = buildUrl(applied, cursor, kind);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["trust-receipts", kind ?? "all", applied, cursor],
    queryFn: (): Promise<TrustReceiptsListResponse> =>
      apiClient.get(
        url,
        TrustReceiptsListResponseSchema
      ) as Promise<TrustReceiptsListResponse>,
    placeholderData: (prev: TrustReceiptsListResponse | undefined) => prev,
  });

  // Opciones de los desplegables: sólo herramientas que existen en la tienda.
  // Un servidor sin este endpoint deja el desplegable en «Todas».
  const { data: options } = useQuery({
    queryKey: ["trust-receipt-filter-options"],
    queryFn: (): Promise<z.infer<typeof FilterOptionsSchema>> =>
      apiClient
        .get("/v1/embed/trust/receipt-filters", FilterOptionsSchema)
        .catch(() => ({ tools: [], buckets: [], products: [] })) as Promise<
        z.infer<typeof FilterOptionsSchema>
      >,
    staleTime: 5 * 60 * 1000,
  });
  const toolOptions = options?.tools ?? [];
  const productOptions = options?.products ?? [];

  const dateOrderInvalid = !!draft.from && !!draft.to && draft.from > draft.to;

  const applyFilters = (e: React.FormEvent): void => {
    e.preventDefault();
    if (dateOrderInvalid) return;
    setApplied(draft);
    setCursor(null);
    setAccumulated([]);
  };

  const setField =
    <K extends keyof AppliedFilters>(key: K) =>
    (value: AppliedFilters[K]): void =>
      setDraft((prev) => ({ ...prev, [key]: value }));

  // Accumulate items from paginated loads
  React.useEffect(() => {
    if (data?.items) {
      if (cursor === null) {
        setAccumulated(data.items);
      } else {
        setAccumulated((prev) => {
          const existingIds = new Set(prev.map((r) => r.id));
          const newItems = data.items.filter((r) => !existingIds.has(r.id));
          return [...prev, ...newItems];
        });
      }
    }
  }, [data, cursor]);

  const handleLoadMore = (): void => {
    if (data?.nextCursor) {
      setCursor(data.nextCursor);
    }
  };

  const displayItems =
    accumulated.length > 0 ? accumulated : (data?.items ?? []);

  return (
    <div className="p-6 max-w-6xl">
      {showIntro && (
        <>
          {/* Descripción para el comercio */}
          <div className="mb-3 rounded-lg border border-blue-100 bg-blue-50 px-5 py-4">
            <p className="text-sm leading-relaxed text-blue-800">
              {t.trustReceiptsList.description}
            </p>
          </div>

          {/* Ventajas para el comercio */}
          <div className="mb-3 rounded-lg border border-green-100 bg-green-50 px-5 py-4">
            <p className="text-sm leading-relaxed text-green-800">
              {t.trustReceiptsList.merchantBenefits}
            </p>
          </div>

          {/* Nivel de regulación */}
          <div className="mb-3 rounded-lg border border-amber-100 bg-amber-50 px-5 py-4">
            <p className="text-sm leading-relaxed text-amber-800">
              {t.trustReceiptsList.merchantRegulation}
            </p>
          </div>

          {/* Enlace informativo */}
          <div className="mb-5 text-right">
            <a
              href={safeHref(
                `https://trusteed.xyz/${locale}/trust/trust-receipt`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-indigo-600 underline hover:text-indigo-800"
            >
              {t.trustReceiptsList.learnMore} →
            </a>
          </div>
        </>
      )}

      {/* Filters */}
      <form
        onSubmit={applyFilters}
        className="mb-4 flex flex-wrap items-end gap-3"
        aria-label={t.trustReceiptsList.filtersAria}
      >
        <input
          type="search"
          placeholder={t.trustReceiptsList.filterSearch}
          value={draft.q}
          maxLength={200}
          onChange={(e) => setField("q")(e.target.value)}
          className="min-w-[16rem] flex-1 rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.trustReceiptsList.filterSearchAria}
        />
        <input
          type="text"
          placeholder={t.trustReceiptsList.filterOrder}
          value={draft.orderId}
          maxLength={200}
          onChange={(e) => setField("orderId")(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.trustReceiptsList.filterOrderAria}
        />
        <select
          value={draft.product}
          onChange={(e) => setField("product")(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.trustReceiptsList.filterProductAria}
        >
          <option value="">{t.trustReceiptsList.filterProductTodos}</option>
          {productOptions.map((product) => (
            <option key={product} value={product}>
              {product}
            </option>
          ))}
        </select>
        <select
          value={draft.tool}
          onChange={(e) => setField("tool")(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.trustReceiptsList.filterToolAria}
        >
          <option value="">{t.trustReceiptsList.filterToolTodas}</option>
          {toolOptions.map((tool) => (
            <option key={tool} value={tool}>
              {t.trustReceiptsList.toolActions[tool] ?? tool}
            </option>
          ))}
        </select>
        <select
          value={draft.bucket}
          onChange={(e) => setField("bucket")(e.target.value as Bucket)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.trustReceiptsList.filterTypeAria}
        >
          <option value="todos">{t.trustReceiptsList.filterTypeTodos}</option>
          <option value="discovery">
            {t.trustReceiptsList.filterTypeDiscovery}
          </option>
          <option value="customer">
            {t.trustReceiptsList.filterTypeCustomer}
          </option>
          <option value="checkout">
            {t.trustReceiptsList.filterTypeCheckout}
          </option>
        </select>
        <input
          type="text"
          placeholder={t.trustReceiptsList.filterBuyerId}
          value={draft.agentId}
          maxLength={200}
          onChange={(e) => setField("agentId")(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.trustReceiptsList.filterBuyerIdAria}
        />
        <input
          type="date"
          value={draft.from}
          max={draft.to || undefined}
          onChange={(e) => setField("from")(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.trustReceiptsList.filterDateFrom}
        />
        <input
          type="date"
          value={draft.to}
          min={draft.from || undefined}
          onChange={(e) => setField("to")(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.trustReceiptsList.filterDateTo}
        />
        <button
          type="submit"
          disabled={dateOrderInvalid}
          className="rounded bg-gray-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
        >
          {t.trustReceiptsList.filterApply}
        </button>
        {dateOrderInvalid && (
          <p className="w-full text-xs text-red-700" role="alert">
            {t.trustReceiptsList.filterDateOrder}
          </p>
        )}
      </form>

      {/* Error */}
      {isError && (
        <div
          className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {kind === "activity"
            ? t.trustReceiptsList.activityErrorLoading
            : t.trustReceiptsList.errorLoading}{" "}
          {error instanceof Error ? error.message : t.common.errorUnknown}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table
          className="min-w-full divide-y divide-gray-200 text-sm"
          aria-label={
            kind === "activity"
              ? t.trustReceiptsList.activityTableLabel
              : t.trustReceiptsList.tableLabel
          }
        >
          <thead>
            <tr className="text-left text-xs font-medium uppercase tracking-wide text-gray-500">
              <th className="px-4 pb-3 pt-4">
                {t.trustReceiptsList.colNumber}
              </th>
              <th className="px-4 pb-3 pt-4">
                {t.trustReceiptsList.colOperation}
              </th>
              <th className="px-4 pb-3 pt-4">{t.trustReceiptsList.colType}</th>
              <th className="px-4 pb-3 pt-4">{t.trustReceiptsList.colSale}</th>
              <th className="px-4 pb-3 pt-4">
                {t.trustReceiptsList.colProduct}
              </th>
              <th className="px-4 pb-3 pt-4">{t.trustReceiptsList.colBuyer}</th>
              <th className="px-4 pb-3 pt-4">
                {t.trustReceiptsList.colClient}
              </th>
              <th className="px-4 pb-3 pt-4">
                {t.trustReceiptsList.colOutcome}
              </th>
              <th className="px-4 pb-3 pt-4">{t.trustReceiptsList.colDate}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => <RowSkeleton key={i} />)}
            {!isLoading &&
              displayItems.map((receipt) => {
                const view = describeReceipt(receipt);
                return (
                  <tr
                    key={receipt.id}
                    onClick={() => onSelect(receipt)}
                    className="cursor-pointer hover:bg-gray-50 transition-colors"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") onSelect(receipt);
                    }}
                  >
                    <td className="px-4 py-2 font-mono text-xs text-gray-700">
                      {receipt.id.slice(0, 12)}...
                    </td>
                    <td className="px-4 py-2 text-gray-700">
                      {view.action === "tool"
                        ? (t.trustReceiptsList.toolActions[receipt.tool] ??
                          receipt.tool)
                        : actionLabel[view.action]}
                    </td>
                    <td className="px-4 py-2">
                      <BucketBadge bucket={view.type} />
                    </td>
                    <td className="px-4 py-2 font-mono text-xs text-gray-700">
                      {receipt.sale?.orderId ?? "—"}
                    </td>
                    <td className="px-4 py-2 text-gray-700">
                      {receipt.sale?.products.length
                        ? receipt.sale.products
                            .map((p) => `${p.quantity} × ${p.title}`)
                            .join(", ")
                        : "—"}
                    </td>
                    <td className="px-4 py-2 text-gray-700">
                      {receipt.agentId}
                    </td>
                    <td className="px-4 py-2">
                      <AgentClientBadge client={receipt.client} />
                    </td>
                    <td className="px-4 py-2">
                      <ResultBadge result={view.result} />
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {formatUtcDateTime(receipt.createdAt, locale)}
                    </td>
                  </tr>
                );
              })}
            {!isLoading && displayItems.length === 0 && !isError && (
              <tr>
                <td
                  colSpan={9}
                  className="px-4 py-6 text-center text-sm text-gray-500"
                >
                  {kind === "activity"
                    ? t.trustReceiptsList.activityNoEntries
                    : t.trustReceiptsList.noEntries}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Load more */}
      {data?.nextCursor && (
        <div className="mt-4 flex justify-center">
          <button
            onClick={handleLoadMore}
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {t.trustReceiptsList.loadMore}
          </button>
        </div>
      )}
    </div>
  );
};

export default TrustReceiptsList;
