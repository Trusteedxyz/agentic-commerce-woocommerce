import React, { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useT } from "../../lib/i18n.js";

interface WpConfig {
  restRoot?: string;
  nonce?: string;
}

/** Config que inyecta `trusteed-init.js` en el back office de PrestaShop. */
interface PsConfig {
  ajaxUrl?: string;
  adminToken?: string;
}

/** Transporte: WordPress (REST + nonce) o PrestaShop (AJAX + token de admin). */
type Transport =
  | { kind: "wp"; cfg: WpConfig }
  | { kind: "ps"; ajaxUrl: string; adminToken: string; action: string };

/** Rutas con equivalente en PrestaShop → acción AJAX del controlador admin. */
const PS_ACTIONS: Record<string, { status: string; sync: string }> = {
  "paypal-sync": { status: "paypalSyncStatus", sync: "paypalSync" },
};

export interface SyncStatus {
  available: boolean;
  enabled: boolean;
  mode: string | null;
  last4: string | null;
  /** El servidor rechazó la clave (p. ej. `secret_key_not_allowed`). */
  rejected_reason?: string | null;
}

/** Textos opcionales: activar en dos pasos, dejar de compartir y claves rechazadas. */
export interface SyncExtras {
  confirmActivate?: { ask: string; yes: string; cancel: string };
  disconnect?: {
    btn: string;
    ask: string;
    yes: string;
    cancel: string;
    failed: string;
  };
  /** `rejected_reason` del estado → mensaje para el comerciante. */
  rejected?: Record<string, string>;
}

interface SyncResult {
  ok: boolean;
  code: string;
  reason?: string;
}

export interface WooPlatformSyncProps {
  /** Ruta REST bajo `trusteed/v1/` (p. ej. `stripe-sync`). */
  route: string;
  /** Texto del botón, pista y prefijo del error, ya traducidos. */
  labels: { btn: string; hint: string; failed: string } & SyncExtras;
  /** Cómo se muestra el modo que devuelve el servidor. */
  formatMode: (mode: string | null) => string;
  onDone: () => void;
  onError: (msg: string) => void;
}

const resolveTransport = (route: string): Transport | null => {
  const g = window as unknown as {
    __AMCP_CONFIG__?: WpConfig;
    __AMCP_PS_CONFIG__?: PsConfig;
  };
  const wp = g.__AMCP_CONFIG__;
  if (wp?.restRoot && wp.nonce) return { kind: "wp", cfg: wp };
  const ps = g.__AMCP_PS_CONFIG__;
  const actions = PS_ACTIONS[route];
  if (ps?.ajaxUrl && ps.adminToken && actions) {
    return {
      kind: "ps",
      ajaxUrl: ps.ajaxUrl,
      adminToken: ps.adminToken,
      action: actions.status,
    };
  }
  return null;
};

const call = async <T,>(
  transport: Transport,
  route: string,
  method: "GET" | "POST" | "DELETE"
): Promise<T> => {
  if (transport.kind === "ps") {
    if (method === "DELETE") throw new Error("unsupported");
    const actions = PS_ACTIONS[route] as { status: string; sync: string };
    const action = method === "GET" ? actions.status : actions.sync;
    const url =
      `${transport.ajaxUrl}&ajax=1&action=${action}` +
      `&token=${encodeURIComponent(transport.adminToken)}`;
    const res = await fetch(url, {
      method,
      headers: { Accept: "application/json" },
    });
    return (await res.json()) as T;
  }
  const { cfg } = transport;
  const res = await fetch(`${cfg.restRoot}trusteed/v1/${route}`, {
    method,
    headers: { "X-WP-Nonce": cfg.nonce ?? "", Accept: "application/json" },
  });
  return (await res.json()) as T;
};

/**
 * Entrega a la plataforma la cuenta de pago que el comerciante ya tiene en un
 * plugin de WooCommerce (Stripe, PayPal Payments). El secreto lo lee y lo envía
 * el servidor de WordPress: aquí sólo viajan el estado (modo y últimas 4
 * cifras) y el resultado. En PrestaShop (sólo `paypal-sync`) usa las acciones
 * AJAX del controlador admin con su token. Fuera de ambos no pinta nada.
 */
const WooPlatformSync = ({
  route,
  labels,
  formatMode,
  onDone,
  onError,
}: WooPlatformSyncProps): React.ReactElement | null => {
  const t = useT();
  const cfg = resolveTransport(route);
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [step, setStep] = useState<"idle" | "activate" | "disconnect">("idle");

  useEffect(() => {
    if (!cfg) return;
    let alive = true;
    call<SyncStatus>(cfg, route, "GET")
      .then((s) => alive && setStatus(s))
      .catch(() => alive && setStatus(null));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sync = useMutation({
    mutationFn: () => call<SyncResult>(cfg as Transport, route, "POST"),
    onSuccess: (r) => {
      setStep("idle");
      if (r.ok) {
        setStatus((s) => (s ? { ...s, enabled: true } : s));
        onDone();
        return;
      }
      onError(`${labels.failed}${r.reason ?? r.code}`);
    },
    onError: () => {
      setStep("idle");
      onError(t.common.error);
    },
  });

  const stop = useMutation({
    mutationFn: () =>
      call<{ enabled?: boolean }>(cfg as Transport, route, "DELETE"),
    onSuccess: (r) => {
      setStep("idle");
      if (r.enabled === false) {
        setStatus((s) => (s ? { ...s, enabled: false } : s));
        onDone();
        return;
      }
      onError(labels.disconnect?.failed ?? t.common.error);
    },
    onError: () => {
      setStep("idle");
      onError(labels.disconnect?.failed ?? t.common.error);
    },
  });

  const rejectedMsg = status?.rejected_reason
    ? labels.rejected?.[status.rejected_reason]
    : undefined;
  if (cfg && rejectedMsg) {
    return (
      <p role="alert" className="mt-3 text-sm text-red-600">
        {rejectedMsg}
      </p>
    );
  }
  if (!cfg || !status?.available) return null;

  const confirm = (
    ask: string,
    yes: string,
    cancel: string,
    onYes: () => void,
    busy: boolean
  ): React.ReactElement => (
    <div className="mt-3 rounded border border-amber-300 bg-amber-50 p-3 text-sm">
      <p>{ask}</p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={onYes}
          disabled={busy}
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {yes}
        </button>
        <button
          type="button"
          onClick={() => setStep("idle")}
          disabled={busy}
          className="rounded border px-3 py-1.5 text-sm"
        >
          {cancel}
        </button>
      </div>
    </div>
  );

  if (step === "activate" && labels.confirmActivate) {
    const c = labels.confirmActivate;
    return confirm(c.ask, c.yes, c.cancel, () => sync.mutate(), sync.isPending);
  }
  if (step === "disconnect" && labels.disconnect) {
    const d = labels.disconnect;
    return confirm(d.ask, d.yes, d.cancel, () => stop.mutate(), stop.isPending);
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() =>
          labels.confirmActivate ? setStep("activate") : sync.mutate()
        }
        disabled={sync.isPending}
        className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {sync.isPending ? t.merchantPaymentMethods.connecting : labels.btn}
      </button>
      <p className="mt-1 text-xs text-gray-500">
        {labels.hint} ({formatMode(status.mode)} · …{status.last4})
      </p>
      {status.enabled && labels.disconnect && (
        <button
          type="button"
          onClick={() => setStep("disconnect")}
          className="mt-2 text-sm text-red-600 underline"
        >
          {labels.disconnect.btn}
        </button>
      )}
    </div>
  );
};

export default WooPlatformSync;
