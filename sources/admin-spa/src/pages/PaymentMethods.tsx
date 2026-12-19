/**
 * Payment Methods page for the WP Admin SPA.
 *
 * Fetches GET /v1/merchant/payment-methods and renders a list of methods
 * with a "Rotar credenciales" action that opens a native <dialog> confirm.
 * On confirm, calls POST /v1/merchant/payment-methods/:id/rotate.
 *
 * Audit source 'wp-embed' is sent automatically via X-Embed-Source header
 * by the shared apiClient.
 */
import React, { useRef, useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  PaymentMethodsListResponseSchema,
  PaymentMethodRotateResponseSchema,
  type PaymentMethodRotateRequestSchema,
} from "@agenticmcpstores/merchant-contracts";
import type { z } from "zod";
import { apiClient } from "../lib/apiClient.js";
import { useT } from "../lib/i18n.js";

type RotateRequest = z.infer<typeof PaymentMethodRotateRequestSchema>;

interface Toast {
  id: number;
  message: string;
  type: "success" | "error";
}

const STATE_COLOURS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  active: "bg-green-100 text-green-800",
  error: "bg-red-100 text-red-800",
  disabled: "bg-gray-100 text-gray-500",
};

const ToastItem = ({
  toast,
  onDismiss,
  closeLabel,
}: {
  toast: Toast;
  onDismiss: (id: number) => void;
  closeLabel: string;
}): React.ReactElement => (
  <div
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
      onClick={() => onDismiss(toast.id)}
      className="ml-4 text-white opacity-80 hover:opacity-100"
      aria-label={closeLabel}
    >
      ✕
    </button>
  </div>
);

const PaymentMethods = (): React.ReactElement => {
  const t = useT();
  const qc = useQueryClient();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pendingRotateId, setPendingRotateId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextToastId = useRef(0);

  const STATE_LABELS: Record<string, string> = {
    pending: t.paymentMethods.statePending,
    active: t.paymentMethods.stateActive,
    error: t.paymentMethods.stateError,
    disabled: t.paymentMethods.stateDisabled,
  };

  const addToast = useCallback((message: string, type: "success" | "error") => {
    const id = ++nextToastId.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5_000);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["payment-methods"],
    queryFn: () =>
      apiClient.get(
        "/v1/merchant/payment-methods",
        PaymentMethodsListResponseSchema
      ),
  });

  const rotateMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient.post<
        z.infer<typeof PaymentMethodRotateResponseSchema>,
        RotateRequest
      >(
        `/v1/merchant/payment-methods/${id}/rotate`,
        {},
        PaymentMethodRotateResponseSchema
      ),
    onSuccess: () => {
      addToast(t.paymentMethods.rotateSuccess, "success");
      void qc.invalidateQueries({ queryKey: ["payment-methods"] });
    },
    onError: (err: unknown) => {
      const msg =
        err instanceof Error
          ? err.message
          : t.paymentMethods.rotateErrorFallback;
      addToast(msg, "error");
    },
  });

  const handleRotateClick = useCallback((id: string) => {
    setPendingRotateId(id);
    dialogRef.current?.showModal();
  }, []);

  const handleConfirm = useCallback(() => {
    if (pendingRotateId !== null) {
      rotateMutation.mutate(pendingRotateId);
    }
    dialogRef.current?.close();
    setPendingRotateId(null);
  }, [pendingRotateId, rotateMutation]);

  const handleCancel = useCallback(() => {
    dialogRef.current?.close();
    setPendingRotateId(null);
  }, []);

  return (
    <div className="p-6 max-w-4xl">
      {/* Toast region */}
      <div
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2"
        aria-label={t.common.notifications}
      >
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onDismiss={dismissToast}
            closeLabel={t.paymentMethods.closeNotification}
          />
        ))}
      </div>

      {/* Confirm dialog */}
      <dialog
        ref={dialogRef}
        className="rounded-lg border border-gray-200 p-6 shadow-xl backdrop:bg-black/40 w-80"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-desc"
      >
        <h3
          id="dialog-title"
          className="mb-2 text-lg font-semibold text-gray-900"
        >
          {t.paymentMethods.dialogTitle}
        </h3>
        <p id="dialog-desc" className="mb-6 text-sm text-gray-600">
          {t.paymentMethods.dialogDesc}
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={handleCancel}
            className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            {t.paymentMethods.cancelBtn}
          </button>
          <button
            onClick={handleConfirm}
            disabled={rotateMutation.isPending}
            className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
          >
            {rotateMutation.isPending
              ? t.paymentMethods.rotating
              : t.paymentMethods.confirmBtn}
          </button>
        </div>
      </dialog>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-xl font-semibold text-gray-900">
          {t.paymentMethods.title}
        </h2>

        {isLoading && (
          <div
            className="space-y-3"
            role="status"
            aria-label={t.paymentMethods.ariaLoading}
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded bg-gray-100" />
            ))}
          </div>
        )}

        {isError && (
          <div
            className="rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
            role="alert"
          >
            {t.paymentMethods.errorLoading}{" "}
            {error instanceof Error ? error.message : t.common.errorUnknown}
          </div>
        )}

        {!isLoading && !isError && data && (
          <>
            {data.items.length === 0 ? (
              <p className="text-sm text-gray-500">
                {t.paymentMethods.noMethods}
              </p>
            ) : (
              <ul
                className="divide-y divide-gray-100"
                aria-label={t.paymentMethods.listAriaLabel}
              >
                {data.items.map((method) => (
                  <li
                    key={method.id}
                    className="flex items-center justify-between py-4"
                  >
                    <div className="flex-1 min-w-0 pr-4">
                      <p className="font-medium text-gray-900 truncate">
                        {method.label}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {method.type}
                      </p>
                      {method.errorReason !== null && (
                        <p className="text-xs text-red-600 mt-0.5">
                          {method.errorReason}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          STATE_COLOURS[method.state] ??
                          "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {STATE_LABELS[method.state] ?? method.state}
                      </span>
                      {(method.actions ?? []).includes("rotate") && (
                        <button
                          onClick={() => handleRotateClick(method.id)}
                          disabled={rotateMutation.isPending}
                          className="rounded border border-gray-300 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                          aria-label={t.paymentMethods.rotateBtnLabel.replace(
                            "{{label}}",
                            method.label
                          )}
                        >
                          {t.paymentMethods.rotateBtn}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentMethods;
