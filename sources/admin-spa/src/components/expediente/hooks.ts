/**
 * lectura del expediente de una operación
 * (`GET /v1/embed/merchant/operations/:id/dossier`, solo con
 * `OPERATION_DOSSIER_VIEW_ENABLED` en el servidor). La tienda sale del token.
 * El servidor redacta los textos del expediente en el idioma pedido (`?lang=`).
 */
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import type { Locale } from "../../lib/i18n.js";

const FactSchema = z.object({
  key: z.string(),
  label: z.string(),
  state: z.string(),
  text: z.string(),
  source: z.string(),
  at: z.string().nullable(),
  data: z.object({ overdue: z.boolean() }).partial().optional(),
});

const StepSchema = z.object({
  key: z.string(),
  title: z.string(),
  facts: z.array(FactSchema),
});

export const DossierSchema = z.object({
  operationId: z.string(),
  generatedAt: z.string(),
  steps: z.array(StepSchema),
  incoherences: z.array(z.string()),
  nextActions: z.array(z.string()),
});
export type Dossier = z.infer<typeof DossierSchema>;
export type DossierFact = z.infer<typeof FactSchema>;

// El servidor envuelve en { success, data }.
const EnvelopeSchema = z.object({ data: DossierSchema });

export const useOperationDossier = (
  operationId: string,
  lang: Locale
): UseQueryResult<Dossier> =>
  useQuery({
    queryKey: ["expediente", operationId, lang],
    queryFn: async () => {
      const res = (await apiClient.get(
        `/v1/embed/merchant/operations/${encodeURIComponent(operationId)}/dossier?lang=${lang}`,
        EnvelopeSchema
      )) as z.infer<typeof EnvelopeSchema>;
      return res.data;
    },
    // 404 y 503 son respuestas, no fallos transitorios que reintentar solos.
    retry: false,
  });
