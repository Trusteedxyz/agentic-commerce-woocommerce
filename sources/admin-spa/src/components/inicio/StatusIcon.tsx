import React from "react";

export type IconKind = "ok" | "attention" | "neutral" | "error" | "lock";

const PATHS: Record<IconKind, React.ReactElement> = {
  ok: <path d="M4 10.5l4 4 8-9" />,
  attention: <path d="M10 3.5l7.5 13h-15L10 3.5zM10 8.5v3.5M10 14.5v.5" />,
  neutral: <path d="M4 10h12" />,
  error: <path d="M5 5l10 10M15 5L5 15" />,
  lock: <path d="M6 9V7a4 4 0 018 0v2M5 9h10v8H5V9z" />,
};

/**
 * Icono SVG de estado. Nunca es la única señal: siempre va junto a un texto
 * (el estado no puede depender solo del color ni del dibujo).
 */
export const StatusIcon = ({
  kind,
  className = "",
}: {
  readonly kind: IconKind;
  readonly className?: string;
}): React.ReactElement => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    className={`shrink-0 ${className}`}
  >
    {PATHS[kind]}
  </svg>
);
