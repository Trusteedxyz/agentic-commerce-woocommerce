import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MerchantOrdersListResponseSchema } from "@agenticmcpstores/merchant-contracts";
import type { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { useT, useLocale } from "../../lib/i18n.js";
import { formatUtcDateTime } from "../../lib/dateFormat.js";

type OrdersResponse = z.infer<typeof MerchantOrdersListResponseSchema>;

const PLATFORM_CLASSES: Record<string, string> = {
  SHOPIFY: "bg-blue-100 text-blue-700",
  WOO: "bg-orange-100 text-orange-700",
  ACP: "bg-purple-100 text-purple-700",
};

const STATUS_CLASSES: Record<string, string> = {
  paid: "bg-green-100 text-green-700",
  fulfilled: "bg-teal-100 text-teal-700",
  cancelled: "bg-red-100 text-red-700",
  pending: "bg-gray-100 text-gray-600",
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

const RowSkeleton = (): React.ReactElement => (
  <tr>
    {Array.from({ length: 5 }).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <div className="h-4 animate-pulse rounded bg-gray-100" />
      </td>
    ))}
  </tr>
);

const buildUrl = (cursor: string | null): string => {
  const params = new URLSearchParams({ limit: "20" });
  if (cursor !== null) params.set("cursor", cursor);
  return `/v1/embed/merchant/orders?${params.toString()}`;
};

const MerchantOrders = (): React.ReactElement => {
  const t = useT();
  const locale = useLocale();
  const [cursor, setCursor] = useState<string | null>(null);
  const [accumulated, setAccumulated] = useState<OrdersResponse["items"]>([]);

  const url = buildUrl(cursor);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["merchant-orders", cursor],
    queryFn: (): Promise<OrdersResponse> =>
      apiClient.get(
        url,
        MerchantOrdersListResponseSchema
      ) as Promise<OrdersResponse>,
    placeholderData: (prev: OrdersResponse | undefined) => prev,
  });

  React.useEffect(() => {
    if (data?.items) {
      if (cursor === null) {
        setAccumulated(data.items);
      } else {
        setAccumulated((prev) => {
          const existingIds = new Set(prev.map((o) => o.id));
          return [...prev, ...data.items.filter((o) => !existingIds.has(o.id))];
        });
      }
    }
  }, [data, cursor]);

  const displayItems =
    accumulated.length > 0 ? accumulated : (data?.items ?? []);

  return (
    <div className="p-6 max-w-5xl">
      {isError && (
        <div
          className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {t.merchantOrders.errorLoading}{" "}
          {error instanceof Error ? error.message : t.common.errorUnknown}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table
          className="min-w-full divide-y divide-gray-200 text-sm"
          aria-label={t.merchantOrders.tableLabel}
        >
          <thead>
            <tr className="text-left text-xs font-medium uppercase tracking-wide text-gray-500">
              <th className="px-4 pb-3 pt-4">{t.merchantOrders.colPlatform}</th>
              <th className="px-4 pb-3 pt-4">{t.merchantOrders.colOrderId}</th>
              <th className="px-4 pb-3 pt-4">{t.merchantOrders.colStatus}</th>
              <th className="px-4 pb-3 pt-4">{t.merchantOrders.colTotal}</th>
              <th className="px-4 pb-3 pt-4">{t.merchantOrders.colDate}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => <RowSkeleton key={i} />)}
            {!isLoading &&
              displayItems.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Badge
                      label={order.platform}
                      classes={
                        PLATFORM_CLASSES[order.platform] ??
                        "bg-gray-100 text-gray-700"
                      }
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-700">
                    {order.externalOrderId.length > 16
                      ? `${order.externalOrderId.slice(0, 16)}…`
                      : order.externalOrderId}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      label={order.status}
                      classes={
                        STATUS_CLASSES[order.status] ??
                        "bg-gray-100 text-gray-600"
                      }
                    />
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {order.total.amount} {order.total.currency}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {formatUtcDateTime(order.createdAt, locale)}
                  </td>
                </tr>
              ))}
            {!isLoading && displayItems.length === 0 && !isError && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-6 text-center text-sm text-gray-500"
                >
                  {t.merchantOrders.noOrders}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {data?.nextCursor !== null && data?.nextCursor !== undefined && (
        <div className="mt-4 flex justify-center">
          <button
            onClick={() => {
              if (data.nextCursor !== null) setCursor(data.nextCursor);
            }}
            className="rounded border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {t.merchantOrders.loadMore}
          </button>
        </div>
      )}
    </div>
  );
};

export default MerchantOrders;
