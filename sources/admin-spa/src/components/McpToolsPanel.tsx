import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MerchantMcpToolsSchema,
  type MerchantMcpTools,
} from "@agenticmcpstores/merchant-contracts";
import { z } from "zod";

import { apiClient } from "../lib/apiClient.js";
import { useT } from "../lib/i18n.js";

/**
 * Qué herramientas sirve la tienda — dentro del admin de la propia tienda.
 *
 * El hallazgo C1 («tu tienda sirve menos herramientas de las que anuncia el
 * catálogo») se le pinta al comerciante aquí, en WooCommerce, PrestaShop,
 * Magento u Odoo. La única pantalla para arreglarlo estaba en el panel de
 * Trusteed, detrás de otra sesión: en la práctica, un aviso sin arreglo.
 *
 * DOS COSAS QUE ESTE PANEL TIENE QUE DECIR, y no son adorno:
 *
 *  1. Sin lista guardada, lo que sirve la tienda lo decide un array de NUESTRO
 *     código, no el comerciante. Unas casillas a secas le harían creer que la
 *     lista corta la eligió él.
 *  2. Guardar aquí convierte la lista en decisión suya y **calla el hallazgo**.
 *     Sin avisarlo, este panel sería una forma de silenciar C1 sin entenderlo.
 *
 * El catálogo llega de la API, no del bundle: los plugins se distribuyen
 * aparte y una herramienta nueva no puede exigir publicar cuatro plugins.
 */

const PATH = "/v1/embed/merchant/mcp-tools";

type Bucket = MerchantMcpTools["catalog"][number]["bucket"];

const BUCKET_ORDER: readonly Bucket[] = ["discovery", "customer", "checkout"];

const McpToolsPanel = (): React.ReactElement => {
  const t = useT();
  const qc = useQueryClient();
  const c = t.mcpTools;

  const [edicion, setEdicion] = useState<ReadonlySet<string> | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const query = useQuery<MerchantMcpTools>({
    queryKey: ["merchant-mcp-tools"],
    queryFn: (): Promise<MerchantMcpTools> =>
      apiClient.get(PATH, MerchantMcpToolsSchema) as Promise<MerchantMcpTools>,
  });

  const data = query.data;
  const listaPropia = data?.enabledTools ?? null;

  // Sin lista guardada, lo efectivo es el default que publica la API. Nunca se
  // deriva de una copia local: el bundle envejece por su cuenta.
  const efectivas = useMemo(
    () => listaPropia ?? data?.defaultTools ?? [],
    [listaPropia, data?.defaultTools]
  );
  const marcadas = edicion ?? new Set(efectivas);

  const guardar = useMutation({
    mutationFn: (enabledTools: string[]) =>
      apiClient.put(PATH, { enabledTools }, z.unknown()),
    onMutate: () => {
      setOkMsg(null);
      setErrMsg(null);
    },
    onSuccess: () => {
      setOkMsg(c.saved);
      void qc.invalidateQueries({ queryKey: ["merchant-mcp-tools"] });
    },
    onError: (err) => {
      setErrMsg(
        `${c.saveError} ${err instanceof Error ? err.message : t.common.errorUnknown}`
      );
    },
  });

  const alternar = (toolName: string): void => {
    const siguiente = new Set(marcadas);
    if (siguiente.has(toolName)) siguiente.delete(toolName);
    else siguiente.add(toolName);
    setEdicion(siguiente);
  };

  const cabecera = (
    <div className="border-b border-gray-100 px-6 py-4">
      <h2 className="font-semibold text-gray-900">{c.section}</h2>
      <p className="mt-1 text-sm text-gray-500">{c.sectionDesc}</p>
    </div>
  );

  // Una API que todavía no publica esta ruta contesta 404. Pintar un catálogo
  // vacío se leería como «no sirves nada», que es lo contrario de la verdad.
  if (query.isError) {
    return (
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        {cabecera}
        <div className="p-6">
          <div className="rounded border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
            {c.unsupportedApi}
          </div>
        </div>
      </section>
    );
  }

  if (query.isLoading || !data) {
    return (
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        {cabecera}
        <div className="space-y-3 p-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-12 animate-pulse rounded-lg bg-gray-100"
            />
          ))}
        </div>
      </section>
    );
  }

  const bucketLabel: Record<Bucket, { label: string; hint: string }> = {
    discovery: { label: c.bucketDiscovery, hint: c.bucketDiscoveryHint },
    customer: { label: c.bucketCustomer, hint: c.bucketCustomerHint },
    checkout: { label: c.bucketCheckout, hint: c.bucketCheckoutHint },
  };

  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
      {cabecera}
      <div className="space-y-4 p-6">
        <div className="rounded border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          <p className="font-semibold">
            {listaPropia === null ? c.usingDefaultTitle : c.ownListTitle}
          </p>
          <p className="mt-1">
            {listaPropia === null ? c.usingDefaultBody : c.ownListBody}
          </p>
        </div>

        {BUCKET_ORDER.map((bucket) => {
          const tools = data.catalog.filter((tool) => tool.bucket === bucket);
          if (tools.length === 0) return null;
          return (
            <div key={bucket} className="space-y-2">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">
                  {bucketLabel[bucket].label}
                </h3>
                <p className="text-xs text-gray-500">
                  {bucketLabel[bucket].hint}
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {tools.map((tool) => (
                  <label
                    key={tool.toolName}
                    className="flex items-start gap-2 text-sm text-gray-800"
                  >
                    <input
                      type="checkbox"
                      aria-label={tool.toolName}
                      className="mt-1"
                      checked={marcadas.has(tool.toolName)}
                      onChange={() => alternar(tool.toolName)}
                    />
                    <span>
                      <code className="text-xs">{tool.toolName}</code>
                      {tool.requiresStoreFlag !== undefined && (
                        <span className="block text-xs text-amber-700">
                          {c.needsStoreFlag.replace(
                            "{{flag}}",
                            tool.requiresStoreFlag
                          )}
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}

        <div className="rounded border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {c.saveWarning}
        </div>

        {okMsg && (
          <div className="rounded border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800">
            {okMsg}
          </div>
        )}
        {errMsg && (
          <div
            className="rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
            role="alert"
          >
            {errMsg}
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={guardar.isPending}
            onClick={() => guardar.mutate([...marcadas])}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {guardar.isPending ? c.saving : c.save}
          </button>
          <span className="text-xs text-gray-500">
            {c.counter
              .replace("{{served}}", String(marcadas.size))
              .replace("{{total}}", String(data.catalog.length))}
          </span>
        </div>
      </div>
    </section>
  );
};

export { McpToolsPanel };
export default McpToolsPanel;
