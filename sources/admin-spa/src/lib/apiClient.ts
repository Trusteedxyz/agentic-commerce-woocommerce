/**
 * Shared API client for the embed SPA (WP, PS, Odoo).
 *
 * The client is now reconfigurable. mount() calls reconfigureApiClient()
 * for non-WP hosts so every API call uses the correct source and token broker.
 * All page-level consumers keep `import { apiClient }` unchanged — the exported
 * object delegates to the current active instance via Proxy.
 */
import {
  createApiClient,
  type ApiClient,
} from "@agenticmcpstores/merchant-contracts";
import { tokenManager } from "./tokenManager.js";

const _defaultGetToken = async (): Promise<string | null> => {
  const existing = await tokenManager.getToken();
  if (existing !== null) return existing;
  return tokenManager.refresh();
};

/**
 * 401 recovery hook for the WP token broker.
 *
 * Proactive refresh in _defaultGetToken handles the common expiry case, but a
 * server-side early 401 (e.g. the broker token was revoked mid-session) reaches
 * the HTTP client as an ApiAuthError. merchant-contracts calls refreshTokenFn
 * once on 401, retries with the new token, and rethrows the original error if
 * this returns null. We force a broker refresh; on failure we clear the stale
 * token (so the next request re-brokers cleanly) and surface the auth error.
 */
const _defaultRefreshToken = async (): Promise<string | null> => {
  try {
    return await tokenManager.refresh();
  } catch {
    tokenManager.clear();
    return null;
  }
};

export type EmbedMountSource =
  | "wp-embed"
  | "ps-embed"
  | "odoo-embed"
  | "magento-embed";

/**
 * resolve API base URL.
 *
 * Prioridad (cambiada en P6 de A1, 2026-11-23): la configuración de EJECUCIÓN que inyecta PHP
 * (`__AMCP_CONFIG__.apiBase`, o `__AMCP_PS_CONFIG__.apiBase` en PrestaShop) > la constante de COMPILACIÓN
 * `VITE_TRUSTEED_API_URL` > fallback de desarrollo.
 *
 * Antes mandaba la de compilación: el bundle del plugin llevaba `https://api.trusteed.xyz` grabado y IGNORABA el
 * `apiBase` del sitio, así que un plugin apuntado a otra API (staging, un entorno local, una instalación propia) hacía
 * que su panel hablara con PRODUCCIÓN con un token que no era de producción. PHP solo inyecta una base que pasa la lista
 * de hosts permitidos del plugin (`Trusteed_Admin_Spa_Loader::resolve_spa_api_base`), y el broker de tokens solo emite
 * token para esas mismas bases, así que dar prioridad a la de ejecución no abre ningún destino nuevo.
 * En producción tiene que haber al menos una de las dos, para que un token no acabe yendo a localhost.
 */
const resolveApiBaseUrl = (fallback?: string): string => {
  const runtimeConfig = (
    window as unknown as { __AMCP_CONFIG__?: { apiBase?: string } }
  ).__AMCP_CONFIG__;
  if (runtimeConfig?.apiBase) return runtimeConfig.apiBase;

  // PS embed injects __AMCP_PS_CONFIG__ instead of __AMCP_CONFIG__
  const psConfig = (
    window as unknown as { __AMCP_PS_CONFIG__?: { apiBase?: string } }
  ).__AMCP_PS_CONFIG__;
  if (psConfig?.apiBase) return psConfig.apiBase;

  const configured = import.meta.env["VITE_TRUSTEED_API_URL"] as
    | string
    | undefined;
  if (configured) return configured;

  if (import.meta.env.PROD) {
    throw new Error(
      "[SECURITY] VITE_TRUSTEED_API_URL or __AMCP_CONFIG__.apiBase is required in production builds. " +
        "Set VITE_TRUSTEED_API_URL to https://api.trusteed.xyz."
    );
  }
  return fallback ?? "http://localhost:4000";
};

// Active instance — starts with WP defaults, replaced by reconfigureApiClient().
let _active: ApiClient = createApiClient({
  baseUrl: resolveApiBaseUrl(),
  source: "wp-embed",
  getToken: _defaultGetToken,
  refreshTokenFn: _defaultRefreshToken,
});
let _activeSource: EmbedMountSource = "wp-embed";
let _activeBaseUrl: string = resolveApiBaseUrl();

export function getActiveEmbedSource(): EmbedMountSource {
  return _activeSource;
}

export function getActiveApiBaseUrl(): string {
  return _activeBaseUrl;
}

/** Replace the shared API client for non-WP hosts. Called by mount() when opts are provided. */
export function reconfigureApiClient(opts: {
  source: EmbedMountSource;
  baseUrl?: string;
  getToken: () => Promise<string | null>;
  /**
   * A11 — cómo pedir un token NUEVO tras un 401. Sin esto, un host que
   * devolviera un token caducado dejaba el panel en error para siempre:
   * `merchant-contracts` sólo reintenta un 401 si hay `refreshTokenFn`.
   */
  refreshToken?: () => Promise<string | null>;
}): void {
  const baseUrl = opts.baseUrl ?? resolveApiBaseUrl();
  _active = createApiClient({
    baseUrl,
    source: opts.source,
    getToken: opts.getToken,
    ...(opts.refreshToken !== undefined
      ? { refreshTokenFn: opts.refreshToken }
      : {}),
  });
  _activeSource = opts.source;
  _activeBaseUrl = baseUrl;
}

/**
 * Stable delegating wrapper — all consumers keep `import { apiClient }` unchanged.
 * Delegates to the current `_active` instance which may be reconfigured by mount().
 */
export const apiClient: ApiClient = new Proxy({} as ApiClient, {
  get(_target, prop: string | symbol) {
    return (_active as any)[prop];
  },
});
