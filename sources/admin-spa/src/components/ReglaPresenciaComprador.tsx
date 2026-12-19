import React from "react";
import { useT } from "../lib/i18n.js";

/**
 * aviso bajo la fila de R043 cuando el comerciante pide la
 * confirmacion del comprador y la tienda no tiene canal para pedirla. Sin diagnostico
 * (`notice` ausente) no se inventa ningun aviso.
 */
export type NoticeR043 = "ok" | "no_passkey_channel";

export const ReglaPresenciaComprador = ({
  notice,
}: {
  readonly notice: NoticeR043 | null | undefined;
}): React.ReactElement | null => {
  const t = useT().misReglas.r043;
  if (notice !== "no_passkey_channel") return null;
  return (
    <div
      role="alert"
      data-testid="regla-presencia-sin-canal"
      className="mt-1 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
    >
      <strong>{t.noChannelTitle}</strong> {t.noChannel}
    </div>
  );
};
