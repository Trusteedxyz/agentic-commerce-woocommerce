/**
 * Botón flotante de soporte — aparece en todas las páginas del panel admin.
 *
 * Flujo:
 *  1. Comerciante pulsa "?" en esquina inferior derecha
 *  2. Se abre modal con textarea para describir el problema
 *  3. La SPA captura automáticamente URL actual y los últimos errores del
 *     panel (errores de red capturados por el propio JS)
 *  4. POST /v1/embed/support/report → devuelve ticketNumber
 *  5. Se muestra confirmación con número de ticket
 *
 * Compatible con WP, PS, Odoo y Shopify (todas usan esta misma SPA).
 */

import React from "react";
import { z } from "zod";
import { apiClient } from "../lib/apiClient.js";
import { useT } from "../lib/i18n.js";

const SupportReportResponseSchema = z.object({
  success: z.boolean(),
  ticketNumber: z.string().optional(),
});

type SubmitState = "idle" | "loading" | "success" | "error";

/** Acumula errores JS capturados en esta sesión de página (max 10). */
const SESSION_ERRORS: string[] = [];

if (typeof window !== "undefined") {
  window.addEventListener("error", (ev) => {
    const entry = `[JS] ${ev.message} at ${ev.filename}:${ev.lineno}`;
    if (!SESSION_ERRORS.includes(entry)) {
      SESSION_ERRORS.unshift(entry);
      if (SESSION_ERRORS.length > 10) SESSION_ERRORS.pop();
    }
  });
  window.addEventListener("unhandledrejection", (ev) => {
    const entry = `[Promise] ${String(ev.reason)}`;
    if (!SESSION_ERRORS.includes(entry)) {
      SESSION_ERRORS.unshift(entry);
      if (SESSION_ERRORS.length > 10) SESSION_ERRORS.pop();
    }
  });
}

type EmbedPlatform = "wp" | "ps" | "odoo" | "shopify" | "unknown";

/** Detecta la plataforma leyendo la config inyectada por el host. */
function detectPlatform(): EmbedPlatform {
  const w = window as unknown as {
    __AMCP_CONFIG__?: { source?: string };
    __AMCP_PS_CONFIG__?: unknown;
  };
  if (w.__AMCP_PS_CONFIG__) return "ps";
  const src = w.__AMCP_CONFIG__?.source;
  if (src === "odoo-embed") return "odoo";
  if (src === "shopify-embed") return "shopify";
  if (src === "wp-embed" || document.getElementById("amcp-root") !== null)
    return "wp";
  return "unknown";
}

export function SupportTicketButton(): React.ReactElement {
  const t = useT();
  const [open, setOpen] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [state, setState] = React.useState<SubmitState>("idle");
  const [ticketNumber, setTicketNumber] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleOpen = (): void => {
    setOpen(true);
    setState("idle");
    setMessage("");
    setTicketNumber(null);
    setErrorMsg(null);
  };

  const handleClose = (): void => {
    setOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (message.trim().length < 10) return;
    setState("loading");
    try {
      const res = await apiClient.post(
        "/v1/embed/support/report",
        {
          platform: detectPlatform(),
          message: message.trim(),
          currentUrl: window.location.href.slice(0, 500),
          errorLogs: SESSION_ERRORS.slice(0, 10),
        },
        SupportReportResponseSchema
      );
      setTicketNumber(res.ticketNumber ?? null);
      setState("success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.common.errorUnknown;
      setErrorMsg(msg);
      setState("error");
    }
  };

  return (
    <>
      {/* Botón flotante */}
      <button
        type="button"
        onClick={handleOpen}
        title={t.support.buttonTitle}
        aria-label={t.support.buttonTitle}
        style={{
          position: "fixed",
          bottom: 24,
          right: 24,
          width: 44,
          height: 44,
          borderRadius: "50%",
          background: "#1a73e8",
          color: "#fff",
          border: "none",
          fontSize: 20,
          fontWeight: 700,
          cursor: "pointer",
          boxShadow: "0 2px 8px rgba(0,0,0,.25)",
          zIndex: 9998,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          lineHeight: 1,
        }}
      >
        ?
      </button>

      {/* Backdrop + modal */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.support.modalTitle}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "flex-end",
            padding: 24,
            background: "rgba(0,0,0,.35)",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 12,
              boxShadow: "0 8px 32px rgba(0,0,0,.2)",
              width: 360,
              maxWidth: "calc(100vw - 48px)",
              padding: 24,
            }}
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>
                {t.support.modalTitle}
              </h2>
              <button
                type="button"
                onClick={handleClose}
                aria-label={t.common.close}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: 20,
                  cursor: "pointer",
                  color: "#555",
                  lineHeight: 1,
                  padding: "2px 6px",
                }}
              >
                ×
              </button>
            </div>

            {/* Estado: éxito */}
            {state === "success" && (
              <div style={{ textAlign: "center", padding: "16px 0" }}>
                <div style={{ fontSize: 40 }}>✅</div>
                <p
                  style={{
                    fontWeight: 700,
                    margin: "12px 0 4px",
                    color: "#1a7f4f",
                  }}
                >
                  {t.support.successTitle}
                </p>
                {ticketNumber && (
                  <p style={{ fontSize: ".85rem", color: "#555" }}>
                    {t.support.ticketLabel} <strong>#{ticketNumber}</strong>
                  </p>
                )}
                <p style={{ fontSize: ".8rem", color: "#888", marginTop: 8 }}>
                  {t.support.successHint}
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  style={{
                    marginTop: 16,
                    background: "#1a73e8",
                    color: "#fff",
                    border: "none",
                    borderRadius: 6,
                    padding: "8px 20px",
                    fontSize: ".9rem",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  {t.common.close}
                </button>
              </div>
            )}

            {/* Estado: formulario */}
            {state !== "success" && (
              <form onSubmit={(e) => void handleSubmit(e)}>
                <p
                  style={{
                    fontSize: ".875rem",
                    color: "#555",
                    margin: "0 0 12px",
                  }}
                >
                  {t.support.description}
                </p>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t.support.placeholder}
                  rows={5}
                  maxLength={2000}
                  required
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    border: "1px solid #ccc",
                    borderRadius: 6,
                    padding: "8px 10px",
                    fontSize: ".875rem",
                    resize: "vertical",
                    fontFamily: "inherit",
                  }}
                />
                <p
                  style={{
                    fontSize: ".75rem",
                    color: "#888",
                    margin: "4px 0 12px",
                  }}
                >
                  {t.support.autoLogsNote}
                </p>

                {state === "error" && errorMsg && (
                  <p
                    role="alert"
                    style={{
                      color: "#c0392b",
                      fontSize: ".8rem",
                      margin: "0 0 10px",
                    }}
                  >
                    {errorMsg}
                  </p>
                )}

                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    justifyContent: "flex-end",
                  }}
                >
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={state === "loading"}
                    style={{
                      background: "none",
                      border: "1px solid #ccc",
                      borderRadius: 6,
                      padding: "7px 16px",
                      fontSize: ".875rem",
                      cursor: "pointer",
                    }}
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={state === "loading" || message.trim().length < 10}
                    style={{
                      background:
                        state === "loading" || message.trim().length < 10
                          ? "#a0c4f1"
                          : "#1a73e8",
                      color: "#fff",
                      border: "none",
                      borderRadius: 6,
                      padding: "7px 18px",
                      fontSize: ".875rem",
                      fontWeight: 600,
                      cursor:
                        state === "loading" || message.trim().length < 10
                          ? "not-allowed"
                          : "pointer",
                    }}
                  >
                    {state === "loading" ? t.support.sending : t.support.send}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
