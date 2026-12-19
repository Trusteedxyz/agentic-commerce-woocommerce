/**
 * Pure HTTP client for the trusteed Trust Center + Merchant Center API.
 *
 * Zero React dependencies. Token injection is per-host via `getToken`.
 * Each host (Shopify Remix embed, WP SPA, portal) wires its own:
 *   - Shopify: `() => shopify.idToken()` from App Bridge.
 *   - WP:      `() => wpRestBroker.fetchToken()` (in-memory, never DOM).
 *   - portal:  `() => session.accessToken`.
 *
 * Source flag is sent as `X-Embed-Source` header so backend audit log can
 * differentiate origin.
 */
import type { ZodSchema } from "zod";
import { ZodError } from "zod";
import {
  ApiClientError,
  ApiAuthError,
  ApiValidationError,
  buildErrorFromResponse,
  type ApiErrorBody,
} from "./errors.js";

export type EmbedSource =
  | "portal"
  | "shopify-embed"
  | "wp-embed"
  | "ps-embed"
  | "odoo-embed"
  | "magento-embed";

export type FetchLike = (
  input: string,
  init?: RequestInit
) => Promise<Response>;

export interface ApiClientConfig {
  /** Base URL of trusteed API, e.g. https://api.trusteed.xyz */
  readonly baseUrl: string;
  /** Resolves the auth token to attach as `Authorization: Bearer <token>`. */
  readonly getToken: () => Promise<string | null> | string | null;
  /**
   * TEAH-073: Called on 401 to obtain a fresh access token via the refresh
   * endpoint. Hosts supply their own implementation (Shopify App Bridge idToken
   * re-fetch, WP REST token broker, portal session refresh). Returns the new
   * access token, or null if refresh fails — in which case the original
   * ApiAuthError is rethrown after one attempt.
   */
  readonly refreshTokenFn?: () => Promise<string | null>;
  /** Identifies the host issuing the request, sent as X-Embed-Source. */
  readonly source: EmbedSource;
  /** Optional fetch override (testing). Defaults to global fetch. */
  readonly fetchImpl?: FetchLike;
  /** Optional default request timeout in ms. */
  readonly timeoutMs?: number;
}

export interface RequestOptions {
  readonly signal?: AbortSignal;
  readonly idempotencyKey?: string;
}

export interface ApiClient {
  get<T>(
    path: string,
    schema: ZodSchema<T>,
    options?: RequestOptions
  ): Promise<T>;
  post<T, Req = unknown>(
    path: string,
    body: Req,
    schema: ZodSchema<T>,
    options?: RequestOptions
  ): Promise<T>;
  put<T, Req = unknown>(
    path: string,
    body: Req,
    schema: ZodSchema<T>,
    options?: RequestOptions
  ): Promise<T>;
  del<T>(
    path: string,
    schema: ZodSchema<T>,
    options?: RequestOptions
  ): Promise<T>;
}

const buildHeaders = async (
  config: ApiClientConfig,
  hasBody: boolean,
  idempotencyKey?: string
): Promise<Record<string, string>> => {
  const token = await Promise.resolve(config.getToken());
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Embed-Source": config.source,
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  if (hasBody) headers["Content-Type"] = "application/json";
  return headers;
};

/**
 * `buildHeaders` adjunta el token del comercio a toda petición, así
 * que una URL absoluta solo se acepta si es del origen de `baseUrl`.
 */
const assertSameOrigin = (absolute: string, baseUrl: string): string => {
  let sameOrigin = false;
  try {
    sameOrigin = new URL(absolute).origin === new URL(baseUrl).origin;
  } catch {
    // URL ilegible: se trata como ajena.
  }
  if (!sameOrigin) {
    throw new ApiClientError("cross_origin_request_blocked", {
      status: 0,
      body: null,
      url: absolute,
    });
  }
  return absolute;
};

const parseBody = async (
  response: Response
): Promise<{ body: ApiErrorBody | null; raw: unknown }> => {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return { body: null, raw: null };
  }
  try {
    const raw = (await response.json()) as unknown;
    return { body: raw as ApiErrorBody, raw };
  } catch {
    return { body: null, raw: null };
  }
};

export const createApiClient = (config: ApiClientConfig): ApiClient => {
  const baseUrl = config.baseUrl.replace(/\/+$/, "");
  const fetchImpl: FetchLike =
    config.fetchImpl ?? ((url, init) => globalThis.fetch(url, init));

  const executeOnce = async <T>(
    method: "GET" | "POST" | "PUT" | "DELETE",
    url: string,
    schema: ZodSchema<T>,
    body: unknown,
    overrideToken: string | null | undefined,
    options?: RequestOptions
  ): Promise<T> => {
    const hasBody = body !== undefined;
    let headers: Record<string, string>;
    if (overrideToken !== undefined) {
      // Retry path: build headers manually with the new token
      headers = {
        Accept: "application/json",
        "X-Embed-Source": config.source,
      };
      if (overrideToken) headers.Authorization = `Bearer ${overrideToken}`;
      if (options?.idempotencyKey)
        headers["Idempotency-Key"] = options.idempotencyKey;
      if (hasBody) headers["Content-Type"] = "application/json";
    } else {
      headers = await buildHeaders(config, hasBody, options?.idempotencyKey);
    }

    const init: RequestInit & { cache: "no-store" } = {
      method,
      headers,
      // Estado del comerciante: nunca de la caché HTTP del navegador. Con la
      // cabecera `max-age=60` del servidor, la lista de pendientes volvía con
      // la compra ya aprobada y Aprobar daba 409 (2026-10-26).
      cache: "no-store",
      ...(hasBody ? { body: JSON.stringify(body) } : {}),
    };
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    if (options?.signal) {
      init.signal = options.signal;
    } else if (config.timeoutMs) {
      const controller = new AbortController();
      init.signal = controller.signal;
      timeoutId = setTimeout(() => controller.abort(), config.timeoutMs);
    }

    let response: Response;
    try {
      response = await fetchImpl(url, init);
    } finally {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    }
    const { raw, body: errorBody } = await parseBody(response);

    if (!response.ok) {
      const retryAfter = response.headers.get("retry-after");
      throw buildErrorFromResponse({
        status: response.status,
        body: errorBody,
        url,
        retryAfterHeader: retryAfter,
      });
    }

    try {
      return schema.parse(raw);
    } catch (err) {
      if (err instanceof ZodError) {
        throw new ApiValidationError({
          body: errorBody,
          url,
          issues: err.issues,
        });
      }
      throw new ApiClientError("response_schema_parse_failed", {
        status: response.status,
        body: errorBody,
        url,
      });
    }
  };

  const request = async <T>(
    method: "GET" | "POST" | "PUT" | "DELETE",
    path: string,
    schema: ZodSchema<T>,
    body: unknown,
    options?: RequestOptions
  ): Promise<T> => {
    const url = path.startsWith("http")
      ? assertSameOrigin(path, baseUrl)
      : `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;

    try {
      return await executeOnce(method, url, schema, body, undefined, options);
    } catch (err) {
      // TEAH-073: on 401, attempt one token refresh then retry
      if (err instanceof ApiAuthError && config.refreshTokenFn !== undefined) {
        const newToken = await config.refreshTokenFn();
        if (newToken !== null) {
          return executeOnce(method, url, schema, body, newToken, options);
        }
      }
      throw err;
    }
  };

  return {
    get: (path, schema, options) =>
      request("GET", path, schema, undefined, options),
    post: (path, body, schema, options) =>
      request("POST", path, schema, body, options),
    put: (path, body, schema, options) =>
      request("PUT", path, schema, body, options),
    del: (path, schema, options) =>
      request("DELETE", path, schema, undefined, options),
  };
};
