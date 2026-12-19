/**
 * «Agencias con acceso». Rutas `/v1/embed/merchant/agency-links/*`: la tienda sale
 * del token. Con las banderas apagadas la API responde 404 y la sección no aparece.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";

const LinkSchema = z.object({
  id: z.string(),
  agencyId: z.string(),
  agencyName: z.string().optional(),
  status: z.string(),
  scope: z.string().optional(),
  acceptedAt: z.string().nullable().optional(),
  lastAccess: z
    .object({ at: z.string(), person: z.string().nullable() })
    .nullable()
    .optional(),
  pendingConfirmation: z.boolean(),
});
export type AgencyLink = z.infer<typeof LinkSchema>;

const ListSchema = z.object({
  success: z.literal(true),
  data: z.object({ links: z.array(LinkSchema) }),
});
const LogSchema = z.object({
  success: z.literal(true),
  data: z.object({
    accesses: z.array(
      z.object({
        at: z.string().nullable(),
        person: z.string().nullable(),
        resource: z.string(),
      })
    ),
    changes: z.array(
      z.object({
        at: z.string().nullable(),
        type: z.string(),
        person: z.string().nullable(),
      })
    ),
  }),
});
export type AgencyLog = z.infer<typeof LogSchema>["data"];
const OkSchema = z.object({ success: z.literal(true) });

const BASE = "/v1/embed/merchant/agency-links";
const KEY = ["agencias", "links"] as const;

/** Sin reintentos: un 404 (bandera apagada) no mejora y ocultaría la sección tarde. */
export const useAgencyLinks = (): UseQueryResult<AgencyLink[]> =>
  useQuery({
    queryKey: KEY,
    queryFn: async () => (await apiClient.get(BASE, ListSchema)).data.links,
    retry: false,
  });

export const useAgencyLog = (linkId: string | null) =>
  useQuery({
    queryKey: ["agencias", "log", linkId],
    enabled: linkId !== null,
    queryFn: async () =>
      (
        await apiClient.get(
          `${BASE}/${encodeURIComponent(linkId as string)}/log`,
          LogSchema
        )
      ).data,
  });

export const useAgencyAction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; kind: "revoke" | "confirm" }) =>
      apiClient.post(
        `${BASE}/${encodeURIComponent(v.id)}/${v.kind}`,
        {},
        OkSchema
      ),
    onSettled: () => void qc.invalidateQueries({ queryKey: KEY }),
  });
};
