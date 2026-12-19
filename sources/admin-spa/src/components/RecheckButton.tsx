/**
 * P1 — el botón que cierra el ciclo.
 *
 * Hasta ahora el panel diagnosticaba y ahí terminaba: el comerciante arreglaba
 * algo y esperaba al barrido de las 03:40 UTC para saber si había servido.
 * Hasta 26 h para cerrar un ciclo que el motor cierra en segundos. Eso es lo
 * que convertía el panel en un informe en vez de una herramienta.
 *
 * Tres estados, y los tres importan:
 *
 *  - **Comprobando.** Sin señal visible, pulsar el botón no parece hacer nada
 *    durante los segundos que tarda el barrido, y el comerciante vuelve a
 *    pulsar. La señal viene del servidor (`coherence.refreshing`), no de un
 *    booleano local, para que siga siendo cierta si recarga la página o abre
 *    el panel en otra pestaña.
 *  - **Espera un momento** (429). El freno protege LA TIENDA DEL COMERCIANTE:
 *    cada comprobación lanza 16 sondas contra su propio conector. Se dice
 *    cuántos segundos faltan; un botón que se limita a no funcionar es peor
 *    que no tenerlo.
 *  - **Ya estaba corriendo** (200). No es un error y no se pinta como tal: le
 *    confirma que su pulsación anterior sirvió.
 */

import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { apiClient } from "../lib/apiClient.js";
import type { Translations } from "../lib/i18n.js";

const RecheckResponseSchema = z.object({
  status: z.enum(["started", "already_running", "too_soon"]),
  retryAfterSeconds: z.number().optional(),
});

type Copy = Translations["agentReadiness"];

/**
 * Segundos que faltan cuando el servidor frena.
 *
 * El cliente HTTP convierte un 429 en `ApiRateLimitError` con `retryAfterSeconds`
 * leído de la cabecera. No se accede por `instanceof` —el error viaja desde otro
 * paquete y un `instanceof` a través de bordes de módulo es frágil— sino por la
 * forma, que es lo único que hace falta.
 */
function segundosDeEspera(err: unknown): number | null {
  if (typeof err !== "object" || err === null) return null;
  const s = (err as { retryAfterSeconds?: unknown }).retryAfterSeconds;
  return typeof s === "number" && s > 0 ? s : null;
}

export function RecheckButton({
  c,
  refreshing,
}: {
  c: Copy;
  /** Del servidor: ¿hay un barrido de esta tienda corriendo ahora mismo? */
  readonly refreshing: boolean;
}): React.ReactElement {
  const queryClient = useQueryClient();
  const [espera, setEspera] = React.useState<number | null>(null);

  const mutacion = useMutation({
    mutationFn: async () =>
      apiClient.post(
        "/v1/embed/agent-readiness/recheck",
        {},
        RecheckResponseSchema
      ),
    onMutate: () => setEspera(null),
    onSuccess: () => {
      // Que el panel vuelva a preguntar ya, en vez de esperar al sondeo de
      // 30 s: así `refreshing` llega enseguida y el botón se pone en
      // «comprobando» sin depender de un estado local que mentiría si el
      // barrido no hubiera arrancado de verdad.
      void queryClient.invalidateQueries({ queryKey: ["agent-readiness"] });
    },
    onError: (err: unknown) => setEspera(segundosDeEspera(err)),
  });

  // La cuenta atrás. Sin ella, «espera 47 s» se queda clavado en 47 y el
  // comerciante no sabe cuándo volver a intentarlo.
  React.useEffect(() => {
    if (espera === null || espera <= 0) return;
    const t = setTimeout(
      () => setEspera((s) => (s === null ? null : s - 1)),
      1000
    );
    return () => clearTimeout(t);
  }, [espera]);

  const enEspera = espera !== null && espera > 0;
  const trabajando = refreshing || mutacion.isPending;

  return (
    <div className="amcp-recheck">
      <button
        type="button"
        onClick={() => mutacion.mutate()}
        disabled={trabajando || enEspera}
        aria-busy={trabajando}
      >
        {trabajando ? c.recheck.checking : c.recheck.button}
      </button>

      {/* `role="status"`, no `alert`: es información de progreso, no un aviso.
          Un lector de pantalla no debe interrumpir por esto. */}
      {trabajando && (
        <p role="status">
          <small>{c.recheck.checkingHint}</small>
        </p>
      )}

      {enEspera && (
        <p role="status">
          <small>{c.recheck.tooSoon.replace("{n}", String(espera))}</small>
        </p>
      )}

      {/* Un fallo que NO es el freno: la comprobación no arrancó y hay que
          decirlo. Callarlo dejaría al comerciante esperando un resultado que
          no va a llegar. */}
      {mutacion.isError && !enEspera && (
        <p role="alert">
          <small>{c.recheck.failed}</small>
        </p>
      )}
    </div>
  );
}
