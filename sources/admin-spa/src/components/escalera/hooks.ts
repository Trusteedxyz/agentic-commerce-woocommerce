/**
 * Escalera de confianza (plan 2026-12-06, F1). Rutas espejo del embed:
 * `/v1/embed/merchant/trust-ladder`. Con `TRUST_LADDER_ENABLED` apagada el
 * servidor responde 404 y el componente no pinta nada.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { z } from "zod";
import {
  SetTrustRungResponseSchema,
  TrustLadderStateSchema,
  type SetTrustRungBody,
} from "@agenticmcpstores/merchant-contracts";
import { apiClient } from "../../lib/apiClient.js";

const PATH = "/v1/embed/merchant/trust-ladder";
const KEY = ["escalera", "trust-ladder"] as const;

/** Campo futuro y OPCIONAL del GET: estado por peldaño. Copia local; el contrato del servidor no se toca. */
export const RungInfoSchema = z.object({
  status: z.enum(["available", "with_support", "planned"]),
  caveats: z.array(z.string()).optional(),
});
export type RungInfo = z.infer<typeof RungInfoSchema>;

const LocalStateSchema = TrustLadderStateSchema.extend({
  rungs: z.record(RungInfoSchema).optional(),
});
export type LocalLadderState = z.infer<typeof LocalStateSchema>;

const StateEnvelope = z.object({
  success: z.boolean(),
  data: LocalStateSchema,
});
const SetEnvelope = z.object({
  success: z.boolean(),
  data: SetTrustRungResponseSchema,
});

export const useTrustLadder = (): UseQueryResult<LocalLadderState> =>
  useQuery({
    queryKey: KEY,
    // 404 = bandera apagada: no es un fallo que reintentar.
    retry: false,
    queryFn: async () => {
      const res = (await apiClient.get(PATH, StateEnvelope)) as z.infer<
        typeof StateEnvelope
      >;
      return res.data;
    },
  });

export const useSetTrustRung = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: SetTrustRungBody) =>
      apiClient.post(PATH, body, SetEnvelope),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      // Los modos de las reglas acaban de cambiar: «Mis reglas» debe releerlos.
      void qc.invalidateQueries({ queryKey: ["merchant-rules"] });
    },
  });
};
