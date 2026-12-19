/**
 * Selector de peldaño de la escalera de confianza (plan F1, M3).
 *
 * Reglas de la pantalla:
 *  - 404 (bandera apagada) → no pinta nada.
 *  - Error de lectura → mensaje; nunca se pinta como peldaño ni como 0.
 *  - Hecho `measured:false` → «no hemos podido comprobar este dato», nunca 0.
 *  - El criterio «listo para subir» es orientativo: no bloquea ningún botón.
 *  - Subir a «compra delegada» pide confirmación antes de enviar.
 *  - Sin puntuación ni ranking.
 */
import React, { useState } from "react";
import {
  TRUST_RUNG_IDS,
  type TrustRungId,
} from "@agenticmcpstores/merchant-contracts";
import { useT, type Translations } from "../../lib/i18n.js";
import { fill } from "../inicio/format.js";
import {
  useSetTrustRung,
  useTrustLadder,
  type LocalLadderState,
  type RungInfo,
} from "./hooks.js";

const statusOf = (err: unknown): number | undefined => {
  const s = (err as { status?: unknown } | null)?.status;
  return typeof s === "number" ? s : undefined;
};

type Readiness = NonNullable<
  NonNullable<ReturnType<typeof useTrustLadder>["data"]>["readiness"]
>;

const Facts = ({
  r,
  t,
}: {
  r: Readiness;
  t: Translations;
}): React.ReactElement => {
  const e = t.escalera;
  const nothingMeasured = r.facts.every((f) => !f.measured);
  return (
    <div className="mt-4 rounded border border-gray-200 bg-gray-50 p-3 text-sm">
      <p className="font-medium text-gray-900">{e.readinessTitle}</p>
      <p className="text-gray-600">
        {fill(e.readinessGoal, { to: e.rungs[r.to].title })}
      </p>
      <ul className="mt-2 space-y-1">
        {r.facts.map((f) => (
          <li key={f.key} data-testid={`escalera-hecho-${f.key}`}>
            <span className="text-gray-700">{e.facts[f.key]}: </span>
            {f.measured && f.value !== undefined ? (
              <span className="font-medium">
                {f.value}
                {f.met === undefined
                  ? ""
                  : ` · ${f.met ? e.factMet : e.factNotMet}`}
              </span>
            ) : (
              <span className="text-gray-500">{e.notMeasured}</span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-gray-600">
        {fill(e.guidance, {
          days: r.guidance.minDays,
          approvals: r.guidance.minApprovals,
        })}
      </p>
      {nothingMeasured ? (
        <p data-testid="escalera-no-medido" className="text-gray-500">
          {e.notMeasuredAll}
        </p>
      ) : (
        <p className="text-gray-600">
          {r.meetsGuidance ? e.guidanceMet : e.guidanceNotMet}
        </p>
      )}
    </div>
  );
};

/** Sin `rungs` del servidor se usa el estado conservador (B1). */
const resolveInfo = (
  rung: TrustRungId,
  rungs: LocalLadderState["rungs"],
  e: Translations["escalera"]
): { status: RungInfo["status"]; caveats: string[] } => {
  const fromServer = rungs?.[rung];
  if (fromServer)
    return { status: fromServer.status, caveats: fromServer.caveats ?? [] };
  return {
    status: "with_support",
    caveats: [rung === "cotizar" ? e.cotizarCaveat : e.aprobacionCaveat],
  };
};

const RungExtra = ({
  rung,
  t,
}: {
  rung: TrustRungId;
  t: Translations;
}): React.ReactElement | null => {
  const e = t.escalera;
  if (rung === "con_aprobacion")
    return <p className="mt-1 text-xs text-gray-500">{e.supportedReconfirm}</p>;
  if (rung === "delegada")
    return <p className="mt-1 text-xs text-gray-500">{e.previstoPresence}</p>;
  return null;
};

const MAX_BAND_CENTS = 10_000_000; // tope del contrato del servidor

/**
 * Importe (texto) → céntimos. Vacío → "empty" (no se envía). Inválido (no
 * numérico, ≤ 0, > tope o con más de 2 decimales) → "invalid".
 * Suposición: la moneda de la tienda tiene 2 decimales (100 céntimos/unidad);
 * una moneda de 0 o 3 decimales exigiría leer su exponente.
 */
const parseBand = (text: string): number | "empty" | "invalid" => {
  if (text.trim() === "") return "empty";
  const n = Number(text.replace(",", "."));
  const cents = Math.round(n * 100);
  const ok =
    Number.isFinite(n) &&
    cents >= 1 &&
    cents <= MAX_BAND_CENTS &&
    Math.abs(n * 100 - cents) < 1e-6;
  return ok ? cents : "invalid";
};

export const TrustLadder = (): React.ReactElement | null => {
  const t = useT();
  const e = t.escalera;
  const query = useTrustLadder();
  const setRung = useSetTrustRung();
  const [confirming, setConfirming] = useState<TrustRungId | null>(null);
  const [band, setBand] = useState("");
  const [bandError, setBandError] = useState(false);
  const [saveError, setSaveError] = useState(false);

  if (query.isLoading)
    return (
      <p data-testid="escalera-cargando" className="text-sm text-gray-500">
        {e.loading}
      </p>
    );
  if (query.isError) {
    if (statusOf(query.error) === 404) return null;
    return (
      <p
        data-testid="escalera-error"
        role="alert"
        className="rounded border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-800"
      >
        {e.errorLoading}
      </p>
    );
  }
  if (!query.data) return null;

  const current = query.data.rung;
  const save = (rung: TrustRungId, approvalMinCents?: number): void => {
    setSaveError(false);
    setRung.mutate(
      approvalMinCents === undefined ? { rung } : { rung, approvalMinCents },
      {
        onError: () => setSaveError(true),
        onSettled: () => setConfirming(null),
      }
    );
  };
  const choose = (rung: TrustRungId): void => {
    if (rung === current) return;
    // «delegada» y salir de «personalizado» cambian reglas: confirmar antes.
    if (rung === "delegada" || current === "personalizado") {
      setBandError(false);
      setConfirming(rung);
      return;
    }
    save(rung);
  };
  const confirm = (rung: TrustRungId): void => {
    if (rung !== "delegada") return save(rung);
    const cents = parseBand(band);
    if (cents === "invalid") return setBandError(true);
    setBandError(false);
    save("delegada", cents === "empty" ? undefined : cents);
  };
  const statusLabel = (s: RungInfo["status"]): string =>
    s === "available"
      ? e.statusAvailable
      : s === "with_support"
        ? e.statusSupported
        : e.statusPlanned;

  return (
    <section
      aria-label={e.title}
      className="rounded-lg border border-gray-200 bg-white p-4"
    >
      <h2 className="text-lg font-semibold text-gray-900">{e.title}</h2>
      <p className="mt-1 text-sm text-gray-600">{e.intro}</p>

      {current === "personalizado" && (
        <p
          data-testid="escalera-personalizado"
          className="mt-3 rounded border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800"
        >
          {e.personalizado}
        </p>
      )}

      <div role="radiogroup" aria-label={e.title} className="mt-3 space-y-2">
        {TRUST_RUNG_IDS.map((rung) => {
          const active = rung === current;
          const info = resolveInfo(rung, query.data.rungs, e);
          return (
            <button
              key={rung}
              type="button"
              role="radio"
              aria-checked={active}
              data-rung={rung}
              disabled={setRung.isPending}
              onClick={() => choose(rung)}
              className={`w-full rounded border p-3 text-left ${
                active
                  ? "border-green-500 bg-green-50 ring-2 ring-green-500"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              <span className="flex items-center justify-between">
                <span className="font-medium text-gray-900">
                  {e.rungs[rung].title}
                </span>
                <span className="text-xs text-gray-500">
                  {active ? `${e.current} · ` : ""}
                  {statusLabel(info.status)}
                </span>
              </span>
              <span className="mt-1 block text-sm text-gray-600">
                {e.rungs[rung].description}
              </span>
              {info.caveats.map((cv) => (
                <span key={cv} className="mt-1 block text-xs text-gray-500">
                  {cv}
                </span>
              ))}
              {rung !== "cotizar" && <RungExtra rung={rung} t={t} />}
            </button>
          );
        })}
      </div>

      {setRung.isPending && (
        <p className="mt-2 text-sm text-gray-500">{e.saving}</p>
      )}
      {saveError && (
        <p
          data-testid="escalera-error-guardar"
          role="alert"
          className="mt-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {e.errorSaving}
        </p>
      )}

      {confirming && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            confirming === "delegada"
              ? e.confirmDelegada.title
              : e.confirmFromCustom.title
          }
          className="mt-3 rounded border border-amber-200 bg-amber-50 p-3 text-sm"
        >
          <h3 className="font-semibold text-amber-900">
            {confirming === "delegada"
              ? e.confirmDelegada.title
              : e.confirmFromCustom.title}
          </h3>
          {confirming === "delegada" && (
            <p className="mt-1 text-amber-800">{e.confirmDelegada.body}</p>
          )}
          {current === "personalizado" && (
            <p className="mt-1 text-amber-800">{e.confirmFromCustom.body}</p>
          )}
          {confirming === "delegada" && (
            <>
              <label className="mt-2 block text-amber-900">
                {e.bandLabel}
                <input
                  data-testid="escalera-banda"
                  type="text"
                  inputMode="decimal"
                  value={band}
                  onChange={(ev) => setBand(ev.target.value)}
                  className="mt-1 block w-40 rounded border border-amber-300 px-2 py-1"
                />
              </label>
              <p className="text-xs text-amber-700">{e.bandHint}</p>
              {bandError && (
                <p
                  data-testid="escalera-error-banda"
                  role="alert"
                  className="text-xs text-red-700"
                >
                  {e.bandInvalid}
                </p>
              )}
            </>
          )}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              data-testid="escalera-confirmar"
              disabled={setRung.isPending}
              onClick={() => confirm(confirming)}
              className="rounded bg-gray-900 px-3 py-1 text-white"
            >
              {e.confirmDelegada.confirm}
            </button>
            <button
              type="button"
              data-testid="escalera-cancelar"
              onClick={() => setConfirming(null)}
              className="rounded border border-gray-300 px-3 py-1"
            >
              {e.confirmDelegada.cancel}
            </button>
          </div>
        </div>
      )}

      {query.data.readiness && <Facts r={query.data.readiness} t={t} />}
    </section>
  );
};

export default TrustLadder;
