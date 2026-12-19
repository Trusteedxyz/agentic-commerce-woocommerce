/**
 * Columna 1 — lo que dicen terceros, tal y como lo publican.
 *
 * Extraída de `pages/AgentReadiness.tsx`, que pasaba del límite de tamaño del
 * repositorio. Aquí vive: isagentready.com sólo
 * publica una nota, y el cliente de la API la compone como «B (72/100)» —el
 * único número /100 de un panel que no publica ninguno—. Decisión
 * del usuario: de ese proveedor se enseñan sus hallazgos, sin nota ni letra. La
 * regla vive en `externalScannerView` (`merchant-contracts`), compartida con la
 * app de Shopify.
 */

import React from "react";
import {
  SCORE_ONLY_HEADLINE_SCANNERS,
  externalScannerView,
} from "@agenticmcpstores/merchant-contracts";

import type { Translations } from "../lib/i18n.js";
import { safeHref } from "../lib/safe-href.js";

type Copy = Translations["agentReadiness"];

export interface ExternalScannerViewInput {
  readonly scannerId: string;
  readonly scannedAt: string;
  readonly sourceUrl: string;
  readonly headline?: string | undefined;
  readonly raw?: unknown;
}

function ScannerItem({
  c,
  e,
}: {
  c: Copy;
  e: ExternalScannerViewInput;
}): React.ReactElement {
  const vista = externalScannerView(e);
  const nombre =
    c.external.scanners[e.scannerId as keyof typeof c.external.scanners] ??
    e.scannerId;
  // De un proveedor que sólo publica nota se pintan sus hallazgos, nunca la
  // frase «el proveedor no publicó un resumen»: sí lo publicó, y es una nota.
  const soloHallazgos = SCORE_ONLY_HEADLINE_SCANNERS.includes(e.scannerId);

  return (
    <li>
      <h4>{nombre}</h4>

      {soloHallazgos ? (
        vista.findings.length > 0 ? (
          <>
            <p>
              <small>{c.external.findingsTitle}</small>
            </p>
            <ul className="amcp-external-findings">
              {vista.findings.map((f) => (
                <li key={f.id ?? f.name}>
                  <strong>{f.name}</strong> · {f.status}
                  {f.recommendation !== undefined && (
                    <>
                      {" — "}
                      {f.recommendation}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>{c.external.noFindings}</p>
        )
      ) : (
        /* La etiqueta es DEL PROVEEDOR, palabra por palabra. Si no publicó
           ninguna, se dice — no se fabrica. */
        <p>
          {vista.headline !== undefined && vista.headline !== ""
            ? vista.headline
            : c.external.noHeadline}
        </p>
      )}

      {/* Cada proveedor escanea cuando quiere: la fecha es SUYA. */}
      <p>
        <small>
          {c.external.scannedAt.replace(
            "{fecha}",
            new Date(e.scannedAt).toLocaleString()
          )}
        </small>
      </p>

      <a href={safeHref(e.sourceUrl)} target="_blank" rel="noreferrer">
        {c.external.viewSource}
      </a>
    </li>
  );
}

export function ExternalScanners({
  c,
  external,
}: {
  c: Copy;
  external: readonly ExternalScannerViewInput[];
}): React.ReactElement {
  if (external.length === 0) {
    return (
      <div>
        {/* «No consultado» NO es «no construido»: el código existe, lo que no
            ha pasado es la consulta. */}
        <p>{c.external.notQueried}</p>
        <small>{c.external.notQueriedHint}</small>
      </div>
    );
  }
  return (
    <>
      <ul>
        {external.map((e) => (
          <ScannerItem key={e.scannerId} c={c} e={e} />
        ))}
      </ul>
      {/* Se enseñan todos aunque no coincidan: mezclarlos en una nota nuestra
          obligaría a decidir quién gana. */}
      {external.length > 1 && <small>{c.external.disagreementHint}</small>}
    </>
  );
}
