/**
 * TrustReceiptDownloadButton — descarga el ZIP de comprobante (Fase A / Bloque 3).
 *
 * Cablea la ruta embed `GET /v1/embed/trust/export/:receiptId` (misma que sirve
 * el dashboard, reusando el bundle del panel). El `apiClient` de merchant-contracts
 * valida JSON, así que para el binario (application/zip) hacemos un fetch raw
 * replicando los headers de auth embed: `Authorization: Bearer <token>` +
 * `X-Embed-Source`. base URL, source y token vienen del apiClient/tokenManager
 * compartidos → funciona idéntico en WooCommerce, PrestaShop, Magento y Odoo.
 *
 * Encuadre HONESTO: el ZIP es un registro verificable del contexto firmado de la operación (no prueba la identidad del agente), no evidencia
 * de disputa. El hint bajo el botón lo aclara.
 */
import React, { useState, useCallback } from "react";

import {
  getActiveApiBaseUrl,
  getActiveEmbedSource,
} from "../../lib/apiClient.js";
import { tokenManager } from "../../lib/tokenManager.js";
import { useT } from "../../lib/i18n.js";

async function resolveToken(): Promise<string | null> {
  const existing = await tokenManager.getToken();
  if (existing !== null) return existing;
  try {
    return await tokenManager.refresh();
  } catch {
    return null;
  }
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export interface TrustReceiptDownloadButtonProps {
  receiptId: string;
}

const TrustReceiptDownloadButton = ({
  receiptId,
}: TrustReceiptDownloadButtonProps): React.ReactElement => {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDownload = useCallback(async (): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      const token = await resolveToken();
      const res = await fetch(
        `${getActiveApiBaseUrl()}/v1/embed/trust/export/${encodeURIComponent(receiptId)}`,
        {
          method: "GET",
          headers: {
            "X-Embed-Source": getActiveEmbedSource(),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      if (res.status === 400) {
        setError(t.trustReceiptDetail.downloadErrorInvalid);
        return;
      }
      if (res.status === 409) {
        setError(t.trustReceiptDetail.downloadErrorLegacy);
        return;
      }
      if (!res.ok) {
        setError(t.trustReceiptDetail.downloadErrorGeneric);
        return;
      }

      const blob = await res.blob();
      triggerDownload(blob, `trust-receipt-${receiptId}.zip`);
    } catch {
      setError(t.trustReceiptDetail.downloadErrorGeneric);
    } finally {
      setBusy(false);
    }
  }, [receiptId, t]);

  return (
    <div className="space-y-2">
      <button
        onClick={() => void onDownload()}
        disabled={busy}
        className="w-full rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
      >
        {busy
          ? t.trustReceiptDetail.downloading
          : t.trustReceiptDetail.downloadBundle}
      </button>
      <p className="text-xs text-gray-500">
        {t.trustReceiptDetail.downloadHint}
      </p>
      {error ? (
        <p className="text-xs text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
};

export default TrustReceiptDownloadButton;
