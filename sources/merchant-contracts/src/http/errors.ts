/**
 * Typed errors for the merchant-contracts HTTP client.
 *
 * Hierarchy:
 *   ApiClientError (base)
 *     ├─ ApiAuthError       (401 — token missing/invalid/expired)
 *     ├─ ApiForbiddenError  (403 — authenticated but lacks scope/permission)
 *     ├─ ApiValidationError (422 — body failed Zod, includes parsed issues)
 *     ├─ ApiRateLimitError  (429 — too many requests)
 *     └─ ApiServerError     (5xx)
 *
 * Hosts (Shopify Remix, WP SPA, portal Next.js) catch these and render
 * UX appropriate to their context.
 */

import type { ZodIssue } from "zod";

export interface ApiErrorBody {
  readonly code?: string;
  readonly error?: string;
  readonly message?: string;
  readonly details?: unknown;
  readonly issues?: readonly ZodIssue[];
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody | null;
  readonly url: string;

  constructor(
    message: string,
    options: { status: number; body: ApiErrorBody | null; url: string }
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = options.status;
    this.body = options.body;
    this.url = options.url;
  }
}

export class ApiAuthError extends ApiClientError {
  constructor(options: { body: ApiErrorBody | null; url: string }) {
    super(options.body?.error ?? options.body?.code ?? "auth_required", {
      status: 401,
      body: options.body,
      url: options.url,
    });
    this.name = "ApiAuthError";
  }
}

export class ApiForbiddenError extends ApiClientError {
  readonly portalUpgradeUrl: string | null;
  constructor(options: { body: ApiErrorBody | null; url: string }) {
    super(options.body?.error ?? options.body?.code ?? "forbidden", {
      status: 403,
      body: options.body,
      url: options.url,
    });
    this.name = "ApiForbiddenError";
    const upgradeUrlRaw = (
      options.body?.details as { portal_upgrade_url?: unknown } | undefined
    )?.portal_upgrade_url;
    this.portalUpgradeUrl =
      typeof upgradeUrlRaw === "string" ? upgradeUrlRaw : null;
  }
}

export class ApiValidationError extends ApiClientError {
  readonly issues: readonly ZodIssue[];
  constructor(options: {
    body: ApiErrorBody | null;
    url: string;
    issues?: readonly ZodIssue[];
  }) {
    super(options.body?.message ?? "validation failed", {
      status: 422,
      body: options.body,
      url: options.url,
    });
    this.name = "ApiValidationError";
    this.issues = options.issues ?? options.body?.issues ?? [];
  }
}

export class ApiRateLimitError extends ApiClientError {
  readonly retryAfterSeconds: number | null;
  constructor(options: {
    body: ApiErrorBody | null;
    url: string;
    retryAfterSeconds: number | null;
  }) {
    super(options.body?.error ?? "rate_limited", {
      status: 429,
      body: options.body,
      url: options.url,
    });
    this.name = "ApiRateLimitError";
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

export class ApiServerError extends ApiClientError {
  constructor(options: {
    status: number;
    body: ApiErrorBody | null;
    url: string;
  }) {
    super(options.body?.error ?? options.body?.message ?? "server_error", {
      status: options.status,
      body: options.body,
      url: options.url,
    });
    this.name = "ApiServerError";
  }
}

export const buildErrorFromResponse = (params: {
  status: number;
  body: ApiErrorBody | null;
  url: string;
  retryAfterHeader?: string | null;
}): ApiClientError => {
  const { status, body, url, retryAfterHeader } = params;
  if (status === 401) return new ApiAuthError({ body, url });
  if (status === 403) return new ApiForbiddenError({ body, url });
  if (status === 422) return new ApiValidationError({ body, url });
  if (status === 429) {
    // U11 — en las llamadas cross-origin de los plugins la cabecera no llega
    // (CORS no expone `Retry-After`), pero el cuerpo la repite. La cabecera
    // manda cuando está; si no, el cuerpo; si ninguno es un número, `null`.
    const delCuerpo = (body as { retryAfterSeconds?: unknown } | null)
      ?.retryAfterSeconds;
    const retryAfterSeconds = retryAfterHeader
      ? Number.parseInt(retryAfterHeader, 10)
      : typeof delCuerpo === "number"
        ? delCuerpo
        : null;
    return new ApiRateLimitError({
      body,
      url,
      retryAfterSeconds:
        retryAfterSeconds !== null && Number.isFinite(retryAfterSeconds)
          ? retryAfterSeconds
          : null,
    });
  }
  if (status >= 500) return new ApiServerError({ status, body, url });
  return new ApiClientError(body?.error ?? body?.message ?? `http_${status}`, {
    status,
    body,
    url,
  });
};
