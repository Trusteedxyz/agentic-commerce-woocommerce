/**
 * «¿Por qué esta cifra?»: vista del comercio de la
 * evidencia que sostiene el Trust Score v4.1 publicado.
 *
 * Se pide SOLO al desplegar (nunca en la carga de la página): es la vista
 * de detalle completo del comercio, con pedidos, recibos y flags por id —
 * demasiado para pedirla siempre, y una ruta que puede estar apagada
 * (`TRUST_SCORE_EVIDENCE_REFS_ENABLED`, hoy; 404 de Fastify).
 *
 * `note` aclara que esto EXPLICA la cifra firmada, no la sustituye ni la
 * cambia: no lleva su propia firma.
 */
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { useT, useLocale } from "../../lib/i18n.js";
import { formatUtcDateTime } from "../../lib/dateFormat.js";

type Copy = ReturnType<typeof useT>["trustReceipts"]["evidence"];

const ComponentStatusSchema = z.enum([
  "measured",
  "not_applicable",
  "unreadable",
]);

const FlagRefSchema = z.object({
  id: z.string(),
  type: z.string(),
  severity: z.string(),
  status: z.string(),
  opened_at: z.string(),
});

const SubcomponentSchema = z.object({
  id: z.string(),
  status: ComponentStatusSchema,
  value: z.number().nullable(),
  weight: z.number(),
  effective_weight: z.number().nullable(),
  reason_code: z.string().nullable(),
  reason: z.string().nullable(),
  // C2 — las incidencias asociadas a un subcomponente viven AQUÍ; sin esto,
  // una tienda con todas sus incidencias asociadas pintaba «ninguna
  // incidencia abierta» a pesar de tener incidencias reales abiertas.
  flags: z.array(FlagRefSchema),
});

const EvidenceRefSchema = z.union([
  z.object({ kind: z.literal("signed_score"), tool: z.string() }),
  z.object({
    kind: z.literal("order_counts"),
    human_orders: z.number(),
    agent_orders: z.number(),
    store_age_days: z.number(),
  }),
  z.object({
    kind: z.literal("receipt_counts"),
    status: z.literal("ok"),
    total: z.number(),
    window_days: z.number(),
  }),
  z.object({
    kind: z.literal("receipt_counts"),
    status: z.literal("unreadable"),
  }),
]);

const ComponentSchema = z.object({
  component: z.string(),
  status: ComponentStatusSchema,
  value: z.number().nullable(),
  weight: z.number(),
  effective_weight: z.number().nullable(),
  reason_code: z.string().nullable(),
  reason: z.string().nullable(),
  evidence: z.array(EvidenceRefSchema),
  subcomponents: z.array(SubcomponentSchema),
});

const EvidenceDocumentSchema = z.object({
  view: z.literal("merchant"),
  scoring_version: z.literal("4.1"),
  confidence_level: z.string(),
  score: z.number().nullable(),
  computed_at: z.string(),
  components: z.array(ComponentSchema),
  flags_status: z.enum(["ok", "unreadable"]),
  unattached_flags: z.array(FlagRefSchema),
  note: z.string(),
});
export type EvidenceDocument = z.infer<typeof EvidenceDocumentSchema>;

function statusLabel(c: Copy, status: z.infer<typeof ComponentStatusSchema>) {
  switch (status) {
    case "measured":
      return c.statusMeasured;
    case "not_applicable":
      return c.statusNotApplicable;
    case "unreadable":
      return c.statusUnreadable;
  }
}

/** I8 — el servidor redacta el motivo siempre en castellano; se traduce por código. */
function reasonText(
  c: Copy,
  reasonCode: string | null,
  reason: string | null
): string | null {
  if (reasonCode === null) return reason;
  const known = (c.reasonCodes as Record<string, string | undefined>)[
    reasonCode
  ];
  return known ?? reason;
}

/** C3 — nombre de comercio para un componente; el id interno es el último recurso. */
function componentLabel(c: Copy, id: string): string {
  return (
    (c.componentLabels as Record<string, string | undefined>)[id] ??
    id.replace(/_/g, " ")
  );
}

function plural(c: Copy, one: string, many: string, n: number): string {
  return (c as unknown as Record<string, string>)[n === 1 ? one : many].replace(
    "{{n}}",
    String(n)
  );
}

function OrdersBlock({
  c,
  data: r,
}: {
  c: Copy;
  data: Extract<z.infer<typeof EvidenceRefSchema>, { kind: "order_counts" }>;
}): React.ReactElement {
  return (
    <ul className="amcp-evidence-orders">
      <li>{plural(c, "humanOrdersOne", "humanOrdersMany", r.human_orders)}</li>
      <li>{plural(c, "agentOrdersOne", "agentOrdersMany", r.agent_orders)}</li>
      <li>
        {plural(c, "storeAgeDaysOne", "storeAgeDaysMany", r.store_age_days)}
      </li>
    </ul>
  );
}

function ReceiptsBlock({
  c,
  data: r,
}: {
  c: Copy;
  data: Extract<z.infer<typeof EvidenceRefSchema>, { kind: "receipt_counts" }>;
}): React.ReactElement {
  if (r.status === "unreadable") {
    return <p className="amcp-evidence-receipts">{c.receiptsUnreadable}</p>;
  }
  const text = plural(
    c,
    "receiptsTotalOne",
    "receiptsTotalMany",
    r.total
  ).replace("{{days}}", String(r.window_days));
  return <p className="amcp-evidence-receipts">{text}</p>;
}

/**
 * C3 — sin un mapa de tipos en lenguaje de comercio, no se pinta el tipo ni
 * la severidad en bruto (serían jerga, p. ej. `REPUTATION_WASHING ·
 * CRITICAL`, y para una incidencia eso lee como una acusación). El estado
 * siempre es «abierta» aquí (sólo se listan incidencias abiertas) y el
 * título ya lo dice, así que tampoco se repite.
 */
function FlagsList({
  c,
  flags,
  locale,
}: {
  c: Copy;
  flags: readonly z.infer<typeof FlagRefSchema>[];
  locale: ReturnType<typeof useLocale>;
}): React.ReactElement {
  if (flags.length === 0) return <p>{c.flagsNone}</p>;
  return (
    <ul>
      {flags.map((f) => (
        <li key={f.id}>
          {c.flagOpenedAt.replace(
            "{{date}}",
            formatUtcDateTime(f.opened_at, locale)
          )}
        </li>
      ))}
    </ul>
  );
}

function ComponentCard({
  c,
  component,
  subDim,
}: {
  c: Copy;
  component: z.infer<typeof ComponentSchema>;
  /** Mismo diccionario que ya usa el desglose del Trust Score (`DimensionRow.tsx`). */
  subDim: Readonly<Record<string, string>>;
}): React.ReactElement {
  const orders = component.evidence.find((e) => e.kind === "order_counts");
  const receipts = component.evidence.find((e) => e.kind === "receipt_counts");
  // I9 — un componente sin medir no publica un peso que contradiga su
  // propio motivo ("su peso se reparte"): se usa `effective_weight` (0 si
  // no cuenta) en vez del peso nominal.
  const weightToShow =
    component.status === "measured"
      ? component.weight
      : (component.effective_weight ?? 0);
  const reason = reasonText(c, component.reason_code, component.reason);
  return (
    <div className="amcp-evidence-component" data-status={component.status}>
      <p>
        <strong>{componentLabel(c, component.component)}</strong>{" "}
        <small>
          {statusLabel(c, component.status)} ·{" "}
          {c.weightLabel.replace(
            "{{pct}}",
            String(Math.round(weightToShow * 100))
          )}
        </small>
      </p>
      {reason !== null && <p>{reason}</p>}
      {orders && orders.kind === "order_counts" && (
        <OrdersBlock c={c} data={orders} />
      )}
      {receipts && receipts.kind === "receipt_counts" && (
        <ReceiptsBlock c={c} data={receipts} />
      )}
      {component.subcomponents.length > 0 && (
        <ul>
          {component.subcomponents.map((sub) => {
            const subWeight =
              sub.status === "measured"
                ? sub.weight
                : (sub.effective_weight ?? 0);
            const subReason = reasonText(c, sub.reason_code, sub.reason);
            return (
              <li key={sub.id}>
                {subDim[sub.id] ?? sub.id.replace(/_/g, " ")}:{" "}
                {statusLabel(c, sub.status)} ·{" "}
                {c.weightLabel.replace(
                  "{{pct}}",
                  String(Math.round(subWeight * 100))
                )}
                {subReason !== null && ` — ${subReason}`}
                {sub.flags.length > 0 && (
                  <ul>
                    <li>
                      {plural(
                        c,
                        "flagsCountOne",
                        "flagsCountMany",
                        sub.flags.length
                      )}
                    </li>
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const FLAGS_SECTION_ID = "amcp-evidence-flags";

export function TrustScoreEvidence(): React.ReactElement {
  const t = useT();
  const locale = useLocale();
  const c = t.trustReceipts.evidence;
  const [open, setOpen] = React.useState(false);

  const query = useQuery({
    queryKey: ["trust-score-evidence"],
    queryFn: () =>
      apiClient.get(
        "/v1/embed/merchant/trust-score/evidence",
        EvidenceDocumentSchema
      ) as Promise<EvidenceDocument>,
    enabled: open,
    retry: false,
  });

  // I7 — un 404 (bandera apagada, o `evidence_unavailable` porque la cifra
  // publicada no sale del v4.1) es DISTINTO de una avería (5xx, timeout,
  // respuesta que no pasa el esquema): "todavía no disponible" promete que
  // nunca la habrá, mientras que una avería invita a reintentar.
  const notFound = (query.error as { status?: unknown } | null)?.status === 404;

  return (
    <div className="amcp-trust-score-evidence">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={FLAGS_SECTION_ID}
      >
        {open ? c.toggleHide : c.toggleShow}
      </button>
      {open && (
        <div id={FLAGS_SECTION_ID} style={{ marginTop: 8 }}>
          {query.isLoading && <p>{c.loading}</p>}
          {query.isError && (
            <p role="status">{notFound ? c.unavailable : c.readFailed}</p>
          )}
          {query.data && (
            <div data-testid="trust-score-evidence-doc">
              {query.data.components.map((comp) => (
                <ComponentCard
                  key={comp.component}
                  c={c}
                  component={comp}
                  subDim={t.trustReceipts.subDim}
                />
              ))}
              <p>
                <strong>{c.flagsTitle}</strong>
              </p>
              {query.data.flags_status === "unreadable" ? (
                <p>{c.flagsUnreadable}</p>
              ) : (
                <FlagsList
                  c={c}
                  flags={query.data.unattached_flags}
                  locale={locale}
                />
              )}
              <p>
                <small>{c.note}</small>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
