/**
 * TrustReceiptDetail — slide-in panel showing full receipt details.
 *
 * Props:
 *   receipt — the TrustReceipt to display
 *   onClose — callback when panel is dismissed
 *
 * Closes on backdrop click or "Cerrar" button press.
 */
import React, { useState, useCallback, useEffect, useRef } from "react";
import { TrustReceiptSchema } from "@agenticmcpstores/merchant-contracts";
import { z } from "zod";
import { useT } from "../../lib/i18n.js";
import TrustReceiptDownloadButton from "./TrustReceiptDownloadButton.js";

const LOCALE_TAG = (() => {
  try {
    const w = window as unknown as {
      __AMCP_CONFIG__?: { locale?: string };
      __AMCP_PS_CONFIG__?: { locale?: string };
    };
    const raw =
      w.__AMCP_CONFIG__?.locale ??
      w.__AMCP_PS_CONFIG__?.locale ??
      navigator.language ??
      "en";
    return raw.split(/[-_]/)[0].toLowerCase() === "es" ? "es-ES" : "en-GB";
  } catch {
    return "en-GB";
  }
})();

type TrustReceipt = z.infer<typeof TrustReceiptSchema>;

export interface TrustReceiptDetailProps {
  receipt: TrustReceipt;
  onClose: () => void;
}

const UTC_FORMATTER = new Intl.DateTimeFormat(LOCALE_TAG, {
  dateStyle: "medium",
  timeStyle: "medium",
  timeZone: "UTC",
});

const formatUtc = (iso: string): string => {
  try {
    return `${UTC_FORMATTER.format(new Date(iso))} UTC`;
  } catch {
    return iso;
  }
};

const BUCKET_CLASSES: Record<string, string> = {
  discovery: "bg-blue-50 text-blue-700",
  customer: "bg-purple-50 text-purple-700",
  checkout: "bg-green-50 text-green-700",
};

const Field = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}): React.ReactElement => (
  <div className="py-2">
    <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
      {label}
    </dt>
    <dd className="mt-1 text-sm text-gray-900 break-all">{value}</dd>
  </div>
);

const TrustReceiptDetail = ({
  receipt,
  onClose,
}: TrustReceiptDetailProps): React.ReactElement => {
  const t = useT();
  const [showJws, setShowJws] = useState(false);
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on Escape key
  useEffect(() => {
    const handleKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>): void => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    },
    [onClose]
  );

  const handleCopyJwks = useCallback(async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(receipt.jwksSnapshotUrl ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard not available in all contexts — silent fail
    }
  }, [receipt.jwksSnapshotUrl]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/30"
      onClick={handleBackdropClick}
      aria-modal="true"
      role="dialog"
      aria-label={t.trustReceiptDetail.ariaLabel}
    >
      <div
        ref={panelRef}
        className="h-full w-full max-w-md overflow-y-auto bg-white shadow-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">
            {t.trustReceiptDetail.title}
          </h2>
          <button
            onClick={onClose}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label={t.trustReceiptDetail.closeAriaLabel}
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4">
          <dl className="divide-y divide-gray-100">
            <Field
              label={t.trustReceiptDetail.fieldReceiptId}
              value={receipt.id}
            />
            <Field
              label={t.trustReceiptDetail.fieldBucket}
              value={
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${BUCKET_CLASSES[receipt.bucket] ?? "bg-gray-100 text-gray-700"}`}
                >
                  {receipt.bucket}
                </span>
              }
            />
            <Field
              label={t.trustReceiptDetail.fieldTool}
              value={receipt.tool}
            />
            <Field
              label={t.trustReceiptDetail.fieldAgentId}
              value={receipt.agentId}
            />
            <Field
              label={t.trustReceiptDetail.fieldSigningKey}
              value={receipt.signingKeyKid}
            />
            <Field
              label={t.trustReceiptDetail.fieldDate}
              value={formatUtc(receipt.createdAt)}
            />
            <Field
              label={t.trustReceiptDetail.fieldInputHash}
              value={
                <span className="font-mono text-xs">{receipt.inputHash}</span>
              }
            />
            <Field
              label={t.trustReceiptDetail.fieldOutputHash}
              value={
                <span className="font-mono text-xs">{receipt.outputHash}</span>
              }
            />
          </dl>

          {/* JWS toggle */}
          <div className="mt-4">
            <button
              onClick={() => setShowJws((v) => !v)}
              className="text-sm text-blue-600 underline hover:text-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {showJws
                ? t.trustReceiptDetail.hideJws
                : t.trustReceiptDetail.showJws}
            </button>
            {showJws && (
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-gray-50 p-3 text-xs text-gray-700">
                {receipt.jws}
              </pre>
            )}
          </div>

          {/* Copy JWKS URL — only when a real URL exists (otherwise copying ""
              and flipping to "Copied" would be misleading). */}
          {receipt.jwksSnapshotUrl && (
            <div className="mt-4">
              <button
                onClick={() => void handleCopyJwks()}
                className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {copied
                  ? t.trustReceiptDetail.copied
                  : t.trustReceiptDetail.copyJwksUrl}
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="space-y-3 border-t border-gray-200 px-6 py-4">
          <TrustReceiptDownloadButton receiptId={receipt.id} />
          <button
            onClick={onClose}
            className="w-full rounded bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {t.trustReceiptDetail.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TrustReceiptDetail;
