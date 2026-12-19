/**
 * Compras de agentes que esperan la aprobación del comerciante (R043, R044…),
 * 2026-10-11. Rutas `/v1/embed/merchant/hitl/*`: la tienda sale del token.
 *
 * Se refresca cada 30 s: la ventana para aprobar es de 60 min y el panel puede
 * estar abierto mientras llegan compras nuevas.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";

export const PendingApprovalSchema = z.object({
  id: z.string(),
  ruleCode: z.string(),
  // motivos (códigos cortos). Solo si R070 comparte la pendiente.
  reasons: z.array(z.string()).optional(),
  agentId: z.string().nullable(),
  cart: z
    .object({
      totalCents: z.number(),
      currency: z.string(),
      itemCount: z.number().nullable(),
    })
    .nullable(),
  // Qué se compra (2026-10-26). Opcional: un servidor anterior no lo manda.
  lines: z
    .array(
      z.object({
        name: z.string(),
        quantity: z.number(),
        unitPrice: z.number().optional(),
        variant: z.string().optional(),
        sku: z.string().optional(),
      })
    )
    .optional(),
  createdAt: z.string(),
  expiresAt: z.string(),
});
export type PendingApproval = z.infer<typeof PendingApprovalSchema>;

const PendingListSchema = z.object({ items: z.array(PendingApprovalSchema) });
const CountSchema = z.object({ count: z.number() });
const DecisionSchema = z.object({ status: z.string() });

export const REFRESH_MS = 30_000;

export const usePendingApprovals = (): UseQueryResult<{
  items: PendingApproval[];
}> =>
  useQuery({
    queryKey: ["aprobaciones", "pending"],
    queryFn: () =>
      apiClient.get(
        "/v1/embed/merchant/hitl/pending",
        PendingListSchema
      ) as Promise<{ items: PendingApproval[] }>,
    refetchInterval: REFRESH_MS,
  });

export const usePendingApprovalsCount = (): UseQueryResult<{
  count: number;
}> =>
  useQuery({
    queryKey: ["aprobaciones", "count"],
    queryFn: () =>
      apiClient.get(
        "/v1/embed/merchant/hitl/pending/count",
        CountSchema
      ) as Promise<{ count: number }>,
    refetchInterval: REFRESH_MS,
  });

export const useDecideApproval = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; decision: "approve" | "reject" }) =>
      apiClient.post(
        `/v1/embed/merchant/hitl/${encodeURIComponent(v.id)}/decision`,
        { decision: v.decision },
        DecisionSchema
      ),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["aprobaciones"] });
    },
  });
};

/** Código HTTP de un error del cliente, si lo trae. */
export const statusOf = (err: unknown): number | undefined => {
  const s = (err as { status?: unknown } | null)?.status;
  return typeof s === "number" ? s : undefined;
};
