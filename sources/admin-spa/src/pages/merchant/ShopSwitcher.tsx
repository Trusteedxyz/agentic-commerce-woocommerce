/**
 * ShopSwitcher dropdown for PS multishop support.
 *
 * Fetches allowed shops from /v1/embed/merchant/shops (sourced from JWT scope
 * claim) and renders a <select> when more than one shop is available.
 *
 * Super-admin employees receive all_shops:true — in that case a placeholder
 * list is shown (actual shop names require a PS BO API call deferred to F5+).
 */

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { useT } from "../../lib/i18n.js";

const ShopsResponseSchema = z.object({
  id_shop: z.number().int().positive(),
  allowed_shops: z.array(z.number().int().positive()),
  all_shops: z.boolean(),
});

export type ShopsData = z.infer<typeof ShopsResponseSchema>;

const fetchShops = (): Promise<ShopsData> =>
  apiClient.get("/v1/embed/merchant/shops", ShopsResponseSchema);

interface ShopSwitcherProps {
  /** Called when user selects a different shop. */
  onShopChange?: (idShop: number) => void;
}

const ShopSwitcher = ({
  onShopChange,
}: ShopSwitcherProps): React.ReactElement | null => {
  const t = useT();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["embed-merchant-shops"],
    queryFn: fetchShops,
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return <div className="h-8 w-36 animate-pulse rounded bg-gray-100" />;
  }
  if (isError || !data) return null;

  // Single shop — no switcher needed.
  if (!data.all_shops && data.allowed_shops.length <= 1) return null;

  const shops = data.all_shops
    ? // Super-admin: show current shop + "todos" indicator.
      [
        {
          id: data.id_shop,
          label: t.shopSwitcher.shopLabel.replace(
            "{{id}}",
            String(data.id_shop)
          ),
        },
      ]
    : data.allowed_shops.map((id) => ({
        id,
        label: t.shopSwitcher.shopLabel.replace("{{id}}", String(id)),
      }));

  return (
    <div className="flex items-center gap-2">
      {data.all_shops && (
        <span
          className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700"
          title={t.shopSwitcher.superAdminTitle}
        >
          {t.shopSwitcher.superAdmin}
        </span>
      )}
      <label htmlFor="shop-switcher" className="sr-only">
        {t.shopSwitcher.changeSrOnly}
      </label>
      <select
        id="shop-switcher"
        value={data.id_shop}
        onChange={(e) => onShopChange?.(Number(e.target.value))}
        className="rounded border border-gray-300 bg-white px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      >
        {shops.map((shop) => (
          <option key={shop.id} value={shop.id}>
            {shop.label}
          </option>
        ))}
      </select>
    </div>
  );
};

export default ShopSwitcher;
