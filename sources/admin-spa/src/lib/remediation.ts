/**
 * Enlace de remediación por sonda de coherencia, para la sección de Findings
 * de `pages/AgentReadiness.tsx`.
 *
 * La CLASIFICACIÓN (qué sonda cae en qué categoría) vive en
 * `@agenticmcpstores/merchant-contracts` (`RemediationKind`,
 * `remediationKindFor`) — compartida con la app de Shopify
 * (`apps/shopify-admin/app/lib/probe-remediation.jsx`), para que las dos
 * superficies clasifiquen la MISMA sonda de la MISMA forma. El DESTINO del
 * enlace es propio de cada app: Shopify usa un `<Link>` de React Router;
 * esta SPA navega con `TrusteedEmbed.navigateSection` (mismo mecanismo que
 * ya usa `Inicio.tsx`) para las secciones internas, y un `<a target="_blank">`
 * al panel externo de Trusteed para lo que no tiene equivalente aquí.
 *
 * Verificado: `MisReglas.tsx` gestiona la MISMA tabla (`merchantTrustRule`,
 * regla `R043.agent-checkout-approval-required`) que leen las sondas C7/C8/
 * C10 — mismo backend que en Shopify. Ni ventana de devoluciones
 * (`Store.returnWindowDays`) ni plazo de envío (`Store.shippingEstimateDays`)
 * ni credenciales verificadas tienen página propia en esta SPA (comprobado
 * en `Settings.tsx`/`Seguridad.tsx`); esas tres siguen siendo sólo panel
 * externo, igual que en Shopify.
 */
import {
  RemediationKind,
  remediationKindFor,
} from "@agenticmcpstores/merchant-contracts";
import type { Translations } from "./i18n.js";

const K = RemediationKind;

const DASHBOARD_BASE_URL = "https://trusteed.xyz";

type LinkInfo =
  | { type: "internal"; section: string }
  | { type: "external"; path: string }
  | null;

const KIND_LINK: Record<string, LinkInfo> = {
  [K.MERCHANT_RULES]: { type: "internal", section: "mis-reglas" },
  [K.VERIFICATION]: { type: "external", path: "/dashboard/verification" },
  [K.STORE_POLICY]: { type: "external", path: "/dashboard/stores" },
};

const KIND_TEXT_KEY: Record<
  string,
  keyof Translations["agentReadiness"]["remediation"]
> = {
  [K.MERCHANT_RULES]: "merchantRules",
  [K.VERIFICATION]: "verification",
  [K.STORE_POLICY]: "storePolicy",
  [K.MERCHANT_PLATFORM]: "merchantPlatform",
  [K.TECHNICAL]: "technical",
};

export interface RemediationInfo {
  readonly text: string;
  readonly ctaLabel: string | null;
  readonly link: LinkInfo;
}

/** `probeId` como lo emite el catálogo (`C1`..`C16`). Los findings derivados
 * de la observación de tráfico (`id: "tool-<nombre>"`, ver
 * `build-findings.ts`) no tienen sonda asociada — sin remediación. */
export function remediationFor(
  c: Translations["agentReadiness"],
  probeId: string | null,
  observedCode?: string
): RemediationInfo | null {
  if (!probeId) return null;
  const kind = remediationKindFor(probeId, observedCode);
  const textKey = KIND_TEXT_KEY[kind];
  const link = KIND_LINK[kind] ?? null;
  return {
    text: c.remediation[textKey],
    ctaLabel: link
      ? c.remediation[
          `${textKey}Cta` as keyof Translations["agentReadiness"]["remediation"]
        ]
      : null,
    link,
  };
}

/** `finding.id` es `"probe-C7"` para los derivados de una sonda de
 * coherencia, `"tool-<nombre>"` para los derivados de tráfico observado
 * (ver `findingsFromProbes`/`findingsFromObserved` en `build-findings.ts`). */
export function probeIdFromFindingId(findingId: string): string | null {
  return findingId.startsWith("probe-")
    ? findingId.slice("probe-".length)
    : null;
}

/** Navega dentro del back office sin recarga completa (PS, Odoo) o cambia la
 * URL de WP — mismo patrón que `navigate()` en `Inicio.tsx`. */
export function navigateSection(section: string): void {
  const embed = (
    window as unknown as {
      TrusteedEmbed?: { navigateSection?: (s: string) => void };
    }
  ).TrusteedEmbed;
  if (embed?.navigateSection) {
    embed.navigateSection(section);
    return;
  }
  const url = new URL(window.location.href);
  url.searchParams.set("page", `amcp-${section}`);
  window.location.href = url.toString();
}

export function externalDashboardUrl(path: string): string {
  return `${DASHBOARD_BASE_URL}${path}`;
}
