/**
 * In-memory token manager for the WP Admin SPA.
 *
 * Tokens live ONLY in this closure — never written to localStorage,
 * sessionStorage, cookies, or any DOM attribute.
 *
 * Refresh flow: call WP REST endpoint using the nonce injected via
 * wp_localize_script into window.__AMCP_CONFIG__. The nonce identifies
 * the WP session on the server; the resulting short-lived token is the
 * credential used with the trusteed API.
 */

declare global {
  interface Window {
    __AMCP_CONFIG__: { restRoot: string; nonce: string };
  }
}

export class TokenRefreshError extends Error {
  readonly status: number;
  /** `code` del error REST de WordPress (p. ej. `not_configured`); sin JSON, undefined. */
  readonly code: string | undefined;

  constructor(status: number, serverMessage?: string, code?: string) {
    super(serverMessage ?? `Token refresh failed with HTTP ${status}`);
    this.name = "TokenRefreshError";
    this.status = status;
    this.code = code;
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface TokenManagerConfig {
  /** Override fetch for tests. Defaults to globalThis.fetch. */
  readonly fetchImpl?: FetchLike;
  /** Token lifetime buffer in ms before expiry to trigger proactive refresh. */
  readonly expiryBufferMs?: number;
}

class TokenManager {
  #token: string | null = null;
  #expiresAt: number | null = null;
  #lastRefreshError: {
    at: number;
    status: number;
    message?: string;
    code?: string;
  } | null = null;
  readonly #fetchImpl: FetchLike;
  readonly #expiryBufferMs: number;
  /** How long (ms) to short-circuit repeated refreshes after a 503 "not configured". */
  readonly #notConfiguredCacheMs = 30_000;

  constructor(config: TokenManagerConfig = {}) {
    this.#fetchImpl =
      config.fetchImpl ?? ((url, init) => globalThis.fetch(url, init));
    this.#expiryBufferMs = config.expiryBufferMs ?? 30_000;
  }

  /**
   * Returns the stored token if it has not expired (with buffer).
   * Returns null if the token is absent or about to expire — caller should refresh.
   */
  async getToken(): Promise<string | null> {
    if (this.#token === null || this.#expiresAt === null) {
      return null;
    }
    const nowMs = Date.now();
    if (nowMs >= this.#expiresAt - this.#expiryBufferMs) {
      return null;
    }
    return this.#token;
  }

  /**
   * Calls the WP REST broker to obtain a new token.
   * Stores it in closure memory (never in storage/cookies).
   * Throws TokenRefreshError on 401/403 or unexpected status.
   *
   * Short-circuits for 30 s after a 503 "not configured" to avoid hammering
   * the PHP endpoint once per useQuery on every page load.
   */
  async refresh(): Promise<string> {
    if (
      this.#lastRefreshError !== null &&
      this.#lastRefreshError.status === 503 &&
      Date.now() - this.#lastRefreshError.at < this.#notConfiguredCacheMs
    ) {
      throw new TokenRefreshError(
        this.#lastRefreshError.status,
        this.#lastRefreshError.message,
        this.#lastRefreshError.code
      );
    }

    const config = window.__AMCP_CONFIG__;
    const url = `${config.restRoot}agenticmcps/v1/embed/token`;

    const response = await this.#fetchImpl(url, {
      method: "POST",
      headers: {
        "X-WP-Nonce": config.nonce,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      let serverMessage: string | undefined;
      let serverCode: string | undefined;
      let jsonParseFailed = false;
      try {
        const errorBody = (await response.json()) as {
          message?: unknown;
          code?: unknown;
        };
        if (typeof errorBody.code === "string") serverCode = errorBody.code;
        if (
          typeof errorBody.message === "string" &&
          errorBody.message.length > 0
        ) {
          serverMessage = errorBody.message;
        }
      } catch {
        // non-JSON body: the WP server returned an error page (maintenance, Nginx 503)
        // before WordPress processed the request.
        jsonParseFailed = true;
      }
      if (serverMessage === undefined && jsonParseFailed) {
        serverMessage = `El servidor de WordPress devolvió HTTP ${response.status} sin JSON. Comprueba que el sitio esté activo y que no esté en modo mantenimiento.`;
      }
      this.#lastRefreshError = {
        at: Date.now(),
        status: response.status,
        message: serverMessage,
        code: serverCode,
      };
      throw new TokenRefreshError(response.status, serverMessage, serverCode);
    }

    this.#lastRefreshError = null;
    const data = (await response.json()) as {
      token: string;
      expiresIn?: number;
    };
    const expiresInMs = (data.expiresIn ?? 300) * 1_000;

    // Store ONLY in closure — never touch localStorage, sessionStorage, or cookies
    this.#token = data.token;
    this.#expiresAt = Date.now() + expiresInMs;

    return this.#token;
  }

  /** Clears the token from memory (e.g. on logout or auth error). */
  clear(): void {
    this.#token = null;
    this.#expiresAt = null;
    this.#lastRefreshError = null;
  }
}

export const tokenManager = new TokenManager();

/**
 * Factory for tests — returns a fresh TokenManager with injected fetch.
 */
export const createTokenManager = (config: TokenManagerConfig): TokenManager =>
  new TokenManager(config);
