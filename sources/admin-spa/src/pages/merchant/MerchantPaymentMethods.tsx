import React, { useState, useCallback, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../lib/apiClient.js";
import { useT, useLocale } from "../../lib/i18n.js";
import { formatUtcDateTime } from "../../lib/dateFormat.js";
import WooStripeSync from "./WooStripeSync.js";
import WooPayPalSync from "./WooPayPalSync.js";
import {
  buildWalletConnectPayload,
  getInjectedProvider,
  WalletConnectError,
} from "../../lib/walletConnect.js";

// ── Schema (inline — catálogo embed, no en merchant-contracts) ────────────────

const PaymentMethodSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  maturity: z.enum(["GA", "COMING_SOON"]),
  status: z.string(),
  enabled: z.boolean(),
  connectFlow: z.string(),
  description: z.string(),
  lastHealthAt: z.string().nullable(),
  lastError: z.string().nullable(),
});

const CatalogResponseSchema = z.object({
  items: z.array(PaymentMethodSummarySchema),
});

type PaymentMethodSummary = z.infer<typeof PaymentMethodSummarySchema>;

const AnySchema = z.any();
const ChallengeSchema = z.object({ challenge: z.string() });

// ── Estado UI ─────────────────────────────────────────────────────────────────

const STATUS_CLASSES: Record<string, string> = {
  CONECTADO: "bg-green-100 text-green-700",
  PENDIENTE: "bg-yellow-100 text-yellow-700",
  ERROR: "bg-red-100 text-red-700",
  DESACTIVADO: "bg-gray-100 text-gray-500",
  DISPONIBLE: "bg-gray-100 text-gray-500",
};

// ── Toasts ────────────────────────────────────────────────────────────────────

interface Toast {
  id: number;
  message: string;
  type: "success" | "error";
}

const useToasts = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const add = useCallback((message: string, type: "success" | "error") => {
    const id = ++nextId.current;
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 5_000);
  }, []);
  const remove = useCallback(
    (id: number) => setToasts((p) => p.filter((t) => t.id !== id)),
    []
  );
  return { toasts, add, remove };
};

// ── PayPal (cuenta del comercio): Client ID + Secret ──────────────────────────

const PaypalConnectForm = ({
  onDone,
  onError,
  t,
  reconnect = false,
}: {
  onDone: () => void;
  onError: (msg: string) => void;
  t: ReturnType<typeof useT>;
  /** Cuenta ya conectada: cambiar credenciales exige `force` (si no, 409). */
  reconnect?: boolean;
}): React.ReactElement => {
  const [clientId, setClientId] = useState("");
  const [secret, setSecret] = useState("");
  const qc = useQueryClient();
  const mutation = useMutation({
    // Sin entorno: el backend lo mide con las propias credenciales (D1).
    mutationFn: () =>
      apiClient.post(
        "/v1/embed/merchant/payment-methods/paypal/connect",
        {
          flow: "apiKey",
          accountId: clientId.trim(),
          apiKey: secret,
          ...(reconnect ? { force: true } : {}),
        },
        AnySchema
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["pm-catalog"] });
      onDone();
    },
    onError: (e: unknown) => {
      onError(e instanceof Error ? e.message : t.common.error);
    },
    // El secreto no se conserva ni al acertar ni al fallar.
    onSettled: () => setSecret(""),
  });
  const m = t.merchantPaymentMethods;
  const ready = clientId.trim() !== "" && secret !== "";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) mutation.mutate();
      }}
      className="mt-3 space-y-2"
    >
      <label className="block text-xs text-gray-600">
        {m.paypalClientId}
        <input
          type="text"
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          required
          className="mt-1 w-full rounded border border-gray-300 px-3 py-1.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </label>
      <label className="block text-xs text-gray-600">
        {m.paypalSecret}
        <input
          type="password"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          required
          className="mt-1 w-full rounded border border-gray-300 px-3 py-1.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </label>
      <button
        type="submit"
        disabled={mutation.isPending || !ready}
        className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {mutation.isPending ? m.connecting : m.connectBtn}
      </button>
    </form>
  );
};

// ── ConnectForm ───────────────────────────────────────────────────────────────

const ConnectForm = (props: {
  methodId: string;
  connectFlow: string;
  onDone: () => void;
  onError: (msg: string) => void;
  t: ReturnType<typeof useT>;
}): React.ReactElement =>
  props.methodId === "paypal" && props.connectFlow === "apiKey" ? (
    <>
      <WooPayPalSync onDone={props.onDone} onError={props.onError} />
      <PaypalConnectForm
        onDone={props.onDone}
        onError={props.onError}
        t={props.t}
      />
    </>
  ) : (
    <ApiKeyConnectForm {...props} />
  );

const ApiKeyConnectForm = ({
  methodId,
  connectFlow,
  onDone,
  onError,
  t,
}: {
  methodId: string;
  connectFlow: string;
  onDone: () => void;
  onError: (msg: string) => void;
  t: ReturnType<typeof useT>;
}): React.ReactElement => {
  const [value, setValue] = useState("");
  const qc = useQueryClient();
  // Solo en el build de WordPress (build:wp pone VITE_WP_BUILD=1). El rechazo de
  // sk_ aquí es una ayuda de interfaz, NO una frontera de seguridad: el cliente
  // puede falsear `source`; quien impone la regla es el 400 del backend.
  const wpStripe =
    import.meta.env["VITE_WP_BUILD"] === "1" && methodId === "stripe";
  const post = (payload: unknown) =>
    apiClient.post(
      `/v1/embed/merchant/payment-methods/${encodeURIComponent(methodId)}/connect`,
      payload,
      AnySchema
    );
  const afterConnect = {
    onSuccess: () => {
      setValue("");
      void qc.invalidateQueries({ queryKey: ["pm-catalog"] });
      onDone();
    },
  };
  const mutation = useMutation({
    mutationFn: () =>
      post({
        flow: "apiKey",
        apiKey: value,
        ...(wpStripe ? { source: "manual" } : {}),
      }),
    ...afterConnect,
    onError: (e: unknown) => {
      onError(e instanceof Error ? e.message : t.common.error);
    },
  });
  // ACP (OpenAI/Stripe) liquida con Shared Payment Tokens de Stripe: se
  // conecta apoyándose en la cuenta Stripe ya conectada, sin clave propia.
  const viaStripe = useMutation({
    mutationFn: () => post({ flow: "stripe" }),
    ...afterConnect,
    onError: (e: unknown) => {
      onError(e instanceof Error ? e.message : t.common.error);
    },
  });
  // x402: el comercio firma con su wallet un challenge emitido por el servidor.
  const wallet = useMutation({
    mutationFn: async () =>
      post(
        await buildWalletConnectPayload({
          provider: getInjectedProvider(),
          fetchChallenge: async () =>
            (
              await apiClient.get(
                `/v1/embed/merchant/payment-methods/${encodeURIComponent(methodId)}/connect/challenge`,
                ChallengeSchema
              )
            ).challenge,
        })
      ),
    ...afterConnect,
    onError: (e: unknown) => {
      if (e instanceof WalletConnectError) {
        const m = t.merchantPaymentMethods;
        const byCode = {
          no_wallet: m.walletNoProvider,
          no_account: m.walletNoProvider,
          unsupported_chain: m.walletUnsupportedChain,
          rejected: m.walletRejected,
        } as const;
        onError(byCode[e.code]);
        return;
      }
      onError(e instanceof Error ? e.message : t.common.error);
    },
  });

  if (connectFlow === "wallet") {
    return (
      <div className="mt-3">
        <button
          type="button"
          onClick={() => wallet.mutate()}
          disabled={wallet.isPending}
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {wallet.isPending
            ? t.merchantPaymentMethods.connecting
            : t.merchantPaymentMethods.connectWalletBtn}
        </button>
        <p className="mt-1 text-xs text-gray-500">
          {t.merchantPaymentMethods.walletHint}
        </p>
      </div>
    );
  }

  return (
    <>
      {methodId === "stripe" && (
        <WooStripeSync
          onDone={() => {
            void qc.invalidateQueries({ queryKey: ["pm-catalog"] });
            onDone();
          }}
          onError={onError}
        />
      )}
      {methodId === "acp" && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => viaStripe.mutate()}
            disabled={viaStripe.isPending}
            className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {viaStripe.isPending
              ? t.merchantPaymentMethods.connecting
              : t.merchantPaymentMethods.connectViaStripe}
          </button>
          <p className="mt-1 text-xs text-gray-500">
            {t.merchantPaymentMethods.connectViaStripeHint}
          </p>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!value.trim()) return;
          if (wpStripe && value.trim().startsWith("sk_")) {
            onError(t.merchantPaymentMethods.stripeRestrictedKeyOnly);
            setValue("");
            return;
          }
          mutation.mutate();
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={t.merchantPaymentMethods.connectApiKey}
          required
          className="min-w-0 flex-1 rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={t.merchantPaymentMethods.connectApiKey}
        />
        <button
          type="submit"
          disabled={mutation.isPending || !value.trim()}
          className="shrink-0 rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {mutation.isPending
            ? t.merchantPaymentMethods.connecting
            : t.merchantPaymentMethods.connectBtn}
        </button>
      </form>
    </>
  );
};

// ── Borrar credenciales guardadas (dos pasos) ────────────────────────────────

const DeleteCredentialsButton = ({
  onConfirm,
  busy,
  t,
  className,
}: {
  onConfirm: () => void;
  busy: boolean;
  t: ReturnType<typeof useT>;
  className: string;
}): React.ReactElement => {
  const [asking, setAsking] = useState(false);
  const m = t.merchantPaymentMethods;
  if (!asking) {
    return (
      <button
        onClick={() => setAsking(true)}
        disabled={busy}
        className={className}
      >
        {m.deleteCredentialsBtn}
      </button>
    );
  }
  return (
    <div className="mt-2 rounded border border-amber-300 bg-amber-50 p-3 text-xs">
      <p>{m.deleteCredentialsAsk}</p>
      <div className="mt-2 flex gap-2">
        <button
          onClick={() => {
            setAsking(false);
            onConfirm();
          }}
          disabled={busy}
          className={className}
        >
          {m.deleteCredentialsYes}
        </button>
        <button
          onClick={() => setAsking(false)}
          className="rounded border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
        >
          {m.deleteCredentialsCancel}
        </button>
      </div>
    </div>
  );
};

// ── MethodActions ─────────────────────────────────────────────────────────────

const MethodActions = ({
  method,
  onSuccess,
  onError,
  t,
}: {
  method: PaymentMethodSummary;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  t: ReturnType<typeof useT>;
}): React.ReactElement => {
  const qc = useQueryClient();
  const [showCredentials, setShowCredentials] = useState(false);

  // Builds the useMutation OPTIONS object (no hook call here) so each action can
  // call useMutation directly at the top level — fixed, unconditional hooks
  // instead of the previous makeMutation() helper that called useMutation inside
  // a non-hook function (rules-of-hooks lint disabled).
  const mutationOptions = (action: "disconnect" | "enable" | "disable") => ({
    mutationFn: () =>
      apiClient.post(
        `/v1/embed/merchant/payment-methods/${encodeURIComponent(method.id)}/${action}`,
        {},
        AnySchema
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["pm-catalog"] });
      const labels: Record<string, string> = {
        disconnect: t.merchantPaymentMethods.actionDisconnected,
        enable: t.merchantPaymentMethods.actionEnabled,
        disable: t.merchantPaymentMethods.actionDisabled,
      };
      onSuccess(labels[action] ?? t.merchantPaymentMethods.actionConnected);
    },
    onError: (e: unknown) => {
      onError(
        e instanceof Error ? e.message : t.merchantPaymentMethods.actionError
      );
    },
  });

  const disconnectM = useMutation(mutationOptions("disconnect"));
  const enableM = useMutation(mutationOptions("enable"));
  const disableM = useMutation(mutationOptions("disable"));

  const busy = disconnectM.isPending || enableM.isPending || disableM.isPending;

  if (method.status === "DISPONIBLE") {
    return (
      <ConnectForm
        methodId={method.id}
        connectFlow={method.connectFlow}
        onDone={() => onSuccess(t.merchantPaymentMethods.actionConnected)}
        onError={onError}
        t={t}
      />
    );
  }

  if (method.status === "ERROR") {
    return (
      <>
        {method.lastError && (
          <p className="mt-2 text-xs text-red-600">{method.lastError}</p>
        )}
        <ConnectForm
          methodId={method.id}
          connectFlow={method.connectFlow}
          onDone={() => onSuccess(t.merchantPaymentMethods.actionReconnected)}
          onError={onError}
          t={t}
        />
        {/* PayPal: una desconexión fallida deja la fila en ERROR con las
            credenciales aún posiblemente vivas; hay que poder reintentarla. */}
        {method.id === "paypal" && (
          <DeleteCredentialsButton
            onConfirm={() => disconnectM.mutate()}
            busy={busy}
            t={t}
            className="mt-2 rounded border border-red-300 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
          />
        )}
      </>
    );
  }

  // PayPal con cuenta ya conectada (o conectada sin webhook): permite cambiar
  // credenciales. El servidor exige `force` sólo si está CONECTADO.
  const paypalReconnect =
    method.id === "paypal" &&
    method.connectFlow === "apiKey" &&
    (method.status === "CONECTADO" || method.status === "PENDIENTE");

  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2">
        {method.status === "DESACTIVADO" && (
          <button
            onClick={() => enableM.mutate()}
            disabled={busy}
            className="rounded border border-green-300 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50 disabled:opacity-60"
          >
            {t.merchantPaymentMethods.enableBtn}
          </button>
        )}
        {method.status === "CONECTADO" && (
          <button
            onClick={() => disableM.mutate()}
            disabled={busy}
            className="rounded border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            {t.merchantPaymentMethods.disableBtn}
          </button>
        )}
        <DeleteCredentialsButton
          onConfirm={() => disconnectM.mutate()}
          busy={busy}
          t={t}
          className="rounded border border-red-300 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
        />
      </div>
      {paypalReconnect && !showCredentials && (
        <button
          onClick={() => setShowCredentials(true)}
          className="mt-2 rounded border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
        >
          {t.merchantPaymentMethods.changeCredentialsBtn}
        </button>
      )}
      {paypalReconnect && showCredentials && (
        <PaypalConnectForm
          reconnect
          onDone={() => onSuccess(t.merchantPaymentMethods.actionReconnected)}
          onError={onError}
          t={t}
        />
      )}
    </>
  );
};

// ── Card individual ───────────────────────────────────────────────────────────

const MethodCard = ({
  method,
  onSuccess,
  onError,
  t,
}: {
  method: PaymentMethodSummary;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  t: ReturnType<typeof useT>;
}): React.ReactElement => {
  const locale = useLocale();
  const STATUS_LABEL: Record<string, string> = {
    CONECTADO: t.merchantPaymentMethods.statusConnected,
    PENDIENTE: t.merchantPaymentMethods.statusVerifying,
    ERROR: t.merchantPaymentMethods.statusError,
    DESACTIVADO: t.merchantPaymentMethods.statusDisabled,
    DISPONIBLE: t.merchantPaymentMethods.statusAvailable,
  };

  const statusClass =
    STATUS_CLASSES[method.status] ?? "bg-gray-100 text-gray-500";
  const statusLabel = STATUS_LABEL[method.status] ?? method.status;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium text-gray-900">
            {t.merchantPaymentMethods.methodNames[method.id] ?? method.name}
          </p>
          <p className="mt-0.5 text-xs text-gray-400">
            {t.merchantPaymentMethods.methodDescriptions[method.id] ??
              method.description}
          </p>
          {method.lastHealthAt && (
            <p className="mt-1 text-xs text-gray-400">
              {t.merchantPaymentMethods.verifiedAt.replace(
                "{{date}}",
                formatUtcDateTime(method.lastHealthAt, locale)
              )}
            </p>
          )}
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${statusClass}`}
        >
          {statusLabel}
        </span>
      </div>
      <MethodActions
        method={method}
        onSuccess={onSuccess}
        onError={onError}
        t={t}
      />
    </div>
  );
};

const CardSkeleton = (): React.ReactElement => (
  <div className="h-28 animate-pulse rounded-lg bg-gray-100" />
);

// ── Vista principal ───────────────────────────────────────────────────────────

const MerchantPaymentMethods = (): React.ReactElement => {
  const t = useT();
  const { toasts, add: addToast, remove: removeToast } = useToasts();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["pm-catalog"],
    queryFn: () =>
      apiClient.get(
        "/v1/embed/merchant/payment-methods/catalog",
        CatalogResponseSchema
      ),
  });

  const gaItems = (data?.items ?? []).filter((i) => i.maturity === "GA");
  const soonItems = (data?.items ?? []).filter(
    (i) => i.maturity === "COMING_SOON"
  );

  return (
    <div className="p-6 max-w-3xl">
      {/* Toast region */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            aria-live="polite"
            className={`flex items-center justify-between rounded-lg px-4 py-3 text-sm shadow-md ${
              toast.type === "success"
                ? "bg-green-600 text-white"
                : "bg-red-600 text-white"
            }`}
          >
            <span>{toast.message}</span>
            <button
              onClick={() => removeToast(toast.id)}
              className="ml-4 opacity-80 hover:opacity-100"
              aria-label={t.merchantPaymentMethods.closeBtn}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <p className="mb-5 text-sm text-gray-500">
        {t.merchantPaymentMethods.description}
      </p>

      {isError && (
        <div
          className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {t.merchantPaymentMethods.errorLoading}{" "}
          {error instanceof Error ? error.message : t.common.errorUnknown}
        </div>
      )}

      {/* GA — disponibles */}
      {(isLoading || gaItems.length > 0) && (
        <section className="mb-8">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
            {t.merchantPaymentMethods.sectionAvailable}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {isLoading &&
              Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}
            {!isLoading &&
              gaItems.map((m) => (
                <MethodCard
                  key={m.id}
                  method={m}
                  onSuccess={(msg) => addToast(msg, "success")}
                  onError={(msg) => addToast(msg, "error")}
                  t={t}
                />
              ))}
          </div>
        </section>
      )}

      {/* COMING_SOON */}
      {!isLoading && soonItems.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
            {t.merchantPaymentMethods.sectionComingSoon}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {soonItems.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-4 opacity-70"
              >
                <p className="font-medium text-gray-700">
                  {t.merchantPaymentMethods.methodNames[m.id] ?? m.name}
                </p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {t.merchantPaymentMethods.methodDescriptions[m.id] ??
                    m.description}
                </p>
                <p className="mt-2 text-xs text-gray-400">
                  {t.merchantPaymentMethods.comingSoonLabel}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {!isLoading &&
        gaItems.length === 0 &&
        soonItems.length === 0 &&
        !isError && (
          <p className="text-sm text-gray-500">
            {t.merchantPaymentMethods.noMethods}
          </p>
        )}
    </div>
  );
};

export default MerchantPaymentMethods;
