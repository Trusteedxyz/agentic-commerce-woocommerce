import React from "react";
import { useT } from "../lib/i18n.js";

/**
 * lo que el comerciante tiene que saber de R071 «la compra no coincide
 * con lo pedido», bajo su fila: qué detecta y qué NO prueba, «registrar»
 * como la regla en observación, el aviso de canal de passkey y «sin
 * señal». Va aparte para que `pages/MisReglas.tsx` solo lo monte y no crezca.
 * Sin diagnóstico (`notice` ausente) no se inventa ningún aviso.
 */
export type NoticeR071 = "ok" | "no_signal" | "no_passkey_channel";

interface Props {
  readonly notice: NoticeR071 | null | undefined;
  readonly mode: string | undefined;
  /** la regla solo actúa en el checkout MCP/UCP de Trusteed, no en el del plugin. */
  readonly partial?: boolean;
}

export const ReglaIntencionComprador = ({
  notice,
  mode,
  partial = false,
}: Props): React.ReactElement => {
  const t = useT().misReglas.r071;
  return (
    <div data-testid="regla-intencion-nota" className="mt-1 space-y-1 text-sm">
      <p className="text-gray-600">{t.note}</p>
      {partial && (
        <p
          data-testid="regla-intencion-parcial"
          className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900"
        >
          <strong>{t.partialTitle}</strong> {t.partial}
        </p>
      )}
      {mode === "OBSERVE" && (
        <p
          data-testid="regla-intencion-observe"
          className="rounded border border-gray-200 bg-gray-50 px-3 py-2 text-gray-700"
        >
          {t.observe}
        </p>
      )}
      {notice === "no_signal" && (
        <p
          data-testid="regla-intencion-sin-senal"
          className="rounded border border-gray-200 bg-gray-50 px-3 py-2 text-gray-600"
        >
          {t.noSignal}
        </p>
      )}
      {notice === "no_passkey_channel" && (
        <div
          role="alert"
          data-testid="regla-intencion-sin-canal"
          className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900"
        >
          <strong>{t.noChannelTitle}</strong> {t.noChannel}
        </div>
      )}
    </div>
  );
};

/**
 * lo mismo para R070 «intención del comprador requerida»: qué detecta y
 * qué NO prueba, «registrar» como la regla en observación, «sin señal» y
 * el rótulo de parcial. R070 pide TU aprobación, no la passkey del
 * comprador: no hay aviso de canal de passkey.
 */
export const ReglaIntencionRequerida = ({
  notice,
  mode,
  partial = false,
}: Props): React.ReactElement => {
  const t = useT().misReglas.r070;
  return (
    <div data-testid="regla-requerida-nota" className="mt-1 space-y-1 text-sm">
      <p className="text-gray-600">{t.note}</p>
      {partial && (
        <p
          data-testid="regla-requerida-parcial"
          className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900"
        >
          <strong>{t.partialTitle}</strong> {t.partial}
        </p>
      )}
      {mode === "OBSERVE" && (
        <p
          data-testid="regla-requerida-observe"
          className="rounded border border-gray-200 bg-gray-50 px-3 py-2 text-gray-700"
        >
          {t.observe}
        </p>
      )}
      {notice === "no_signal" && (
        <p
          data-testid="regla-requerida-sin-senal"
          className="rounded border border-gray-200 bg-gray-50 px-3 py-2 text-gray-600"
        >
          {t.noSignal}
        </p>
      )}
    </div>
  );
};
