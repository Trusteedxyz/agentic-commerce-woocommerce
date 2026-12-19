import { useMemo } from "react";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import {
  TrustOverviewSchema,
  MerchantOrdersListResponseSchema,
  MerchantRuleStatsSchema,
  MerchantAgentsListResponseSchema,
  SalesSummarySchema,
  SalesAttributionSchema,
  GuestAgentsListResponseSchema,
} from "@agenticmcpstores/merchant-contracts";
import type { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { utcDayStartIso } from "./format.js";

export type TrustOverview = z.infer<typeof TrustOverviewSchema>;
export type OrdersResponse = z.infer<typeof MerchantOrdersListResponseSchema>;
export type RuleStats = z.infer<typeof MerchantRuleStatsSchema>;
export type SalesSummary = z.infer<typeof SalesSummarySchema>;
export type AgentsResponse = z.infer<typeof MerchantAgentsListResponseSchema>;
export type GuestAgentsResponse = z.infer<typeof GuestAgentsListResponseSchema>;

export const SALES_WINDOW_DAYS = 30;
export const RULES_WINDOW_DAYS = 7;
/** Máximo que acepta la API por página. */
export const ORDERS_PAGE_LIMIT = 100;

/**
 * Cada KPI tiene su propia consulta: que una falle no tumba a las demás. Las
 * que comparten fuente (Protección, Trust Score, Atención y el encabezado leen
 * el mismo overview; las ventas leen el mismo listado) comparten clave, así que
 * React Query hace una sola petición.
 */
export const useOverview = (): UseQueryResult<TrustOverview> =>
  useQuery<TrustOverview>({
    queryKey: ["inicio", "overview"],
    queryFn: (): Promise<TrustOverview> =>
      apiClient.get(
        "/v1/embed/trust/overview",
        TrustOverviewSchema
      ) as Promise<TrustOverview>,
  });

export const useAgentOrders = (): UseQueryResult<OrdersResponse> => {
  const from = useMemo(() => utcDayStartIso(Date.now(), SALES_WINDOW_DAYS), []);
  return useQuery<OrdersResponse>({
    queryKey: ["inicio", "orders", from],
    queryFn: (): Promise<OrdersResponse> =>
      apiClient.get(
        `/v1/embed/merchant/orders?limit=${ORDERS_PAGE_LIMIT}&from=${encodeURIComponent(from)}`,
        MerchantOrdersListResponseSchema
      ) as Promise<OrdersResponse>,
  });
};

/**
 * Resumen de ventas calculado en el servidor (agentes frente al total, por
 * moneda). La SPA no suma páginas de pedidos: el listado de 100 no es el dato.
 */
export const useSalesSummary = (): UseQueryResult<SalesSummary> =>
  useQuery<SalesSummary>({
    queryKey: ["inicio", "sales-summary", SALES_WINDOW_DAYS],
    queryFn: (): Promise<SalesSummary> =>
      apiClient.get(
        `/v1/embed/merchant/sales-summary?days=${SALES_WINDOW_DAYS}`,
        SalesSummarySchema
      ) as Promise<SalesSummary>,
  });

export const useRuleStats = (): UseQueryResult<RuleStats> =>
  useQuery<RuleStats>({
    queryKey: ["inicio", "rule-stats", RULES_WINDOW_DAYS],
    queryFn: (): Promise<RuleStats> =>
      apiClient.get(
        `/v1/embed/merchant/stats?window=${RULES_WINDOW_DAYS}`,
        MerchantRuleStatsSchema
      ) as Promise<RuleStats>,
  });

export const useAgents = (): UseQueryResult<AgentsResponse> =>
  useQuery<AgentsResponse>({
    queryKey: ["inicio", "agents"],
    queryFn: (): Promise<AgentsResponse> =>
      apiClient.get(
        "/v1/embed/merchant/agents",
        MerchantAgentsListResponseSchema
      ) as Promise<AgentsResponse>,
  });

/**
 * Agentes de invitado: `listAgents` los excluye a propósito (decisión M3), así
 * que la tarjeta Agentes los lee aparte. Misma clave que `GuestCheckoutSection`.
 */
export const useGuestAgents = (): UseQueryResult<GuestAgentsResponse> =>
  useQuery<GuestAgentsResponse>({
    queryKey: ["guest-agents"],
    queryFn: (): Promise<GuestAgentsResponse> =>
      apiClient.get(
        "/v1/embed/merchant/guest-agents",
        GuestAgentsListResponseSchema
      ) as Promise<GuestAgentsResponse>,
  });

export type SalesAttributionResponse = z.infer<typeof SalesAttributionSchema>;

/**
 * Ventas por agente (M2). Apagada la bandera del servidor la ruta responde 404:
 * la tarjeta no se muestra y no se reintenta.
 */
export const useSalesByAgent = (): UseQueryResult<SalesAttributionResponse> =>
  useQuery<SalesAttributionResponse>({
    queryKey: ["inicio", "sales-by-agent", SALES_WINDOW_DAYS],
    // Sin reintentos: un 404 (bandera apagada) no debe dejar el esqueleto a la vista.
    retry: false,
    queryFn: (): Promise<SalesAttributionResponse> =>
      apiClient.get(
        `/v1/embed/merchant/sales-by-agent?days=${SALES_WINDOW_DAYS}`,
        SalesAttributionSchema
      ) as Promise<SalesAttributionResponse>,
  });
