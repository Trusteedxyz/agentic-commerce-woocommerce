/**
 * Identificador del agente: abreviado a la vista, entero para llevárselo.
 *
 * El panel pintaba `#{agentId.slice(0, 12)}` y ahí acababa. El identificador
 * estaba en pantalla pero truncado, que es justo lo que impide usarlo.
 *
 * Desde el 2026-09-08 crear un consentimiento MCAP exige el `AgentApiKey.id`
 * real —antes se aceptaba cualquier cadena y no significaba nada—, y ese
 * identificador es un UUID interno que la plataforma materializa desde el `azp`:
 * el comerciante no puede deducirlo. Este panel es el único sitio donde ya lo
 * tiene delante.
 *
 * Tres formas de llevárselo a propósito, no una: el botón cubre el caso normal,
 * el `title` lo enseña al pasar por encima, y el valor entero vive en el DOM
 * dentro de un `<span>` visualmente oculto para quien use lector de pantalla,
 * tenga el portapapeles bloqueado por el navegador, o prefiera seleccionarlo a
 * mano. Un botón que fuera la ÚNICA vía dejaría fuera esos tres casos.
 */
import { useState } from "react";

interface Props {
  readonly agentId: string;
  /** Etiqueta del botón, ya traducida por el llamador. */
  readonly copyLabel: string;
  /** Confirmación tras copiar, ya traducida. Opcional. */
  readonly copiedLabel?: string;
}

const ABREVIADO = 12;

export function AgentIdentifier({
  agentId,
  copyLabel,
  copiedLabel,
}: Props): JSX.Element {
  const [copiado, setCopiado] = useState(false);

  const copiar = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(agentId);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      // El portapapeles puede estar bloqueado por el navegador o por permisos.
      // No es un error que merezca ruido: el identificador entero sigue en el
      // DOM y en el `title`, así que hay dos vías más para llevárselo.
    }
  };

  return (
    <div className="mt-0.5 flex items-center gap-1 text-xs text-gray-400">
      <span title={agentId}>#{agentId.slice(0, ABREVIADO)}</span>
      {/* Entero y disponible sin depender del portapapeles. */}
      <span className="sr-only">{agentId}</span>
      <button
        type="button"
        onClick={() => void copiar()}
        aria-label={copyLabel}
        className="rounded px-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
      >
        {copiado && copiedLabel ? copiedLabel : "⧉"}
      </button>
    </div>
  );
}
