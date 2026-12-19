/**
 * Cómo se describe una fila del registro de auditoría (`/v1/embed/trust/audit`)
 * al comerciante. Gemelo de `apps/shopify-admin/app/lib/audit-entry-format.js`:
 * la SPA es un bundle aparte y no puede importarlo.
 *
 * La fuente es `OAuthAuditLog`: un intento de autenticación por cada llamada de
 * un agente, más algunos eventos de cuenta (renovación de la clave del panel,
 * consentimiento de firma electrónica, borrados RGPD). No contiene pedidos.
 */
import type { Translations } from "../locales/es.js";
import { CLOSING_TOOLS } from "./receiptDisplay.js";

export interface AuditEntryLike {
  readonly source: string;
  readonly outcome: string;
  readonly bucket: string | null;
  readonly tool: string | null;
  readonly agentId: string | null;
  readonly metadata?: Record<string, unknown>;
}

type Labels = Translations["auditEntry"];
type LabelKey = keyof Labels;

/**
 * Métodos MCP que no son tools: la API los guarda en `tool` cuando la petición
 * no es `tools/call`. «unknown» (no pudo leer el método) no se enseña.
 */
const PROTOCOL_METHOD_KEY: Record<string, LabelKey> = {
  initialize: "eventAgentConnected",
  "notifications/initialized": "eventAgentConnected",
  "tools/list": "eventToolsList",
  "resources/list": "eventToolsList",
  "prompts/list": "eventToolsList",
  ping: "eventPing",
};

const REJECTED_OUTCOMES = new Set([
  "rejected",
  "deny",
  "blocked_by_overlay",
  "error",
]);

const OUTCOME_KEY: Record<string, LabelKey> = {
  success: "outcomeSuccess",
  ok: "outcomeSuccess",
  allow: "outcomeSuccess",
  accepted: "outcomeSuccess",
  rejected: "outcomeRejected",
  deny: "outcomeRejected",
  blocked_by_overlay: "outcomeRejected",
  error: "outcomeRejected",
  no_credentials: "outcomeNoCredentials",
  token_refresh_seamless: "outcomeTokenRefresh",
  consent_withdrawn: "outcomeConsentWithdrawn",
};

// Resultados que no son un fallo. La consulta pública tampoco: es un agente
// mirando el catálogo, lo normal.
const OK_OUTCOMES = new Set([
  "success",
  "ok",
  "allow",
  "accepted",
  "no_credentials",
  "token_refresh_seamless",
  "consent_withdrawn",
]);

const AUTH_METHOD_EVENT_KEY: Record<string, LabelKey> = {
  embed_bootstrap_rotate: "eventEmbedKeyRotated",
  esign_withdrawal: "eventEsignWithdrawn",
  esign_disclosure_version_bump: "eventEsignTermsUpdated",
  trust_receipt_policy_change: "eventReceiptPolicyChanged",
  wix_gdpr_erasure: "eventGdprErasure",
  nextauth: "eventDashboardLookup",
};

const BUCKET_EVENT_KEY: Record<string, LabelKey> = {
  checkout: "eventCheckout",
  discovery: "eventDiscovery",
  customer: "eventCustomer",
};

const SOURCE_KEY: Record<string, LabelKey> = {
  "shopify-embed": "sourceShopify",
  "wp-embed": "sourceWp",
  portal: "sourcePortal",
  api: "sourceApi",
  mcp: "sourceMcp",
  webhook: "sourceWebhook",
};

const metaString = (entry: AuditEntryLike, key: string): string | null => {
  const value = entry.metadata?.[key];
  return typeof value === "string" && value.length > 0 ? value : null;
};

export function auditOutcomeLabel(
  entry: AuditEntryLike,
  t: Translations
): string {
  const key = OUTCOME_KEY[entry.outcome];
  return key ? t.auditEntry[key] : entry.outcome || "—";
}

export function auditOutcomeIsOk(entry: AuditEntryLike): boolean {
  return OK_OUTCOMES.has(entry.outcome);
}

/** Lo que pidió el agente, si la fila lo guarda; null si no. */
function toolLabel(tool: string | null, t: Translations): string | null {
  if (!tool || tool === "unknown") return null;
  const protocolKey = PROTOCOL_METHOD_KEY[tool];
  if (protocolKey) return t.auditEntry[protocolKey];
  // Las de cierre no están en `toolActions` (en los comprobantes su texto
  // depende del resultado); aquí es el intento, salga bien o mal.
  if (CLOSING_TOOLS.includes(tool)) return t.auditEntry.toolCloseAttempt;
  const actions = t.trustReceiptsList.toolActions as Record<string, string>;
  return actions[tool] ?? tool.replace(/_/g, " ");
}

export function auditEventLabel(
  entry: AuditEntryLike,
  t: Translations
): string {
  const fromTool = toolLabel(entry.tool, t);
  if (fromTool) return fromTool;
  const accountKey =
    AUTH_METHOD_EVENT_KEY[metaString(entry, "authMethod") ?? ""];
  if (accountKey) return t.auditEntry[accountKey];
  if (entry.outcome === "no_credentials") return t.auditEntry.eventPublicBrowse;
  const bucketKey = entry.bucket ? BUCKET_EVENT_KEY[entry.bucket] : undefined;
  if (bucketKey) return t.auditEntry[bucketKey];
  return entry.source === "mcp"
    ? t.auditEntry.eventAgentConnected
    : t.auditEntry.eventOther;
}

/** Una fila es de un agente si trae su id, una tool o entró por MCP. */
export function auditIsAgent(entry: AuditEntryLike): boolean {
  return Boolean(entry.agentId || entry.tool || entry.source === "mcp");
}

export function auditAgentLabel(
  entry: AuditEntryLike,
  t: Translations
): string {
  if (entry.agentId) return entry.agentId;
  return entry.source === "mcp" ? t.auditEntry.agentAnonymous : "—";
}

export function auditSourceLabel(
  entry: AuditEntryLike,
  t: Translations
): string {
  const key = SOURCE_KEY[entry.source];
  return key ? t.auditEntry[key] : entry.source;
}

/** Motivo de un rechazo, legible si se conoce; tal cual si no; null si no hay. */
export function auditFailReasonLabel(
  entry: AuditEntryLike,
  t: Translations
): string | null {
  // Sólo en los rechazos: Magento guarda en `failReason` los detalles del
  // evento como JSON aunque haya ido bien.
  const reason = metaString(entry, "failReason");
  if (!reason || !REJECTED_OUTCOMES.has(entry.outcome)) return null;
  return reason === "no_valid_credentials"
    ? t.auditEntry.failNoValidCredentials
    : reason;
}
