/**
 * TrustCenter — muestra únicamente el Resumen de confianza.
 *
 * Las pestañas Ventas IA / Claves / Auditoría se han movido a MisVentas
 * para mejor agrupación. Esta página sólo contiene el score y el checklist.
 */
import React, { Suspense } from "react";
import { useT } from "../lib/i18n.js";

const TrustReceiptsPage = React.lazy(() => import("./TrustReceipts.js"));

const PageFallback = ({ loading }: { loading: string }): React.ReactElement => (
  <div className="p-6 text-sm text-gray-500">{loading}</div>
);

const TrustCenter = (): React.ReactElement => {
  const t = useT();
  return (
    <div className="max-w-5xl">
      <h1 className="mb-4 text-xl font-semibold text-gray-900">
        {t.trustCenter.title}
      </h1>
      <Suspense fallback={<PageFallback loading={t.trustCenter.loading} />}>
        <TrustReceiptsPage />
      </Suspense>
    </div>
  );
};

export default TrustCenter;
