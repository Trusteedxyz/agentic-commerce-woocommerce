/**
 * Origen de token con caché para los hosts que no son WordPress (PrestaShop,
 * Magento, Odoo).
 *
 * Cada host pide el token a su propio relay server-side (el secreto nunca sale
 * al navegador), y hasta 2026-09-26 cada uno lo guardaba a mano, mal:
 *
 *  - A11: Magento y Odoo lo pedían UNA vez y lo devolvían para siempre. Caduca
 *    en ≤900 s, así que a los 15 minutos el panel caía en 401.
 *  - B13: PrestaShop leía `expires_at` —segundos epoch— como milisegundos, la
 *    caché no valía nunca y cada llamada pedía un token contra un límite de 10
 *    por minuto y comerciante.
 *
 * Vive en el bundle para que los tres hosts compartan una implementación con
 * tests, en vez de tres copias en JavaScript suelto. Se expone como
 * `window.TrusteedEmbed.createTokenSource`. Tokens sólo en memoria (C-003).
 */

/** Por debajo de esto un número epoch son segundos; por encima, milisegundos. */
const UMBRAL_MS = 1e12;

/**
 * `expires_at` del relay → instante de caducidad en milisegundos, o `null` si no
 * es una fecha. Acepta segundos (número o cadena numérica, que es lo que manda
 * la API y lo que reenvían PHP y Python), milisegundos y fechas ISO.
 */
export function normalizeExpiresAt(raw: unknown): number | null {
  const n =
    typeof raw === "number"
      ? raw
      : typeof raw === "string" && /^\d+(\.\d+)?$/.test(raw.trim())
        ? Number(raw)
        : null;
  if (n !== null) {
    if (!Number.isFinite(n) || n <= 0) return null;
    return n < UMBRAL_MS ? Math.round(n * 1000) : Math.round(n);
  }
  if (typeof raw === "string") {
    const t = Date.parse(raw);
    return Number.isNaN(t) ? null : t;
  }
  return null;
}

export interface RelayTokenResponse {
  readonly token?: string | null;
  readonly expires_at?: unknown;
}

export interface HostTokenSourceOptions {
  readonly now?: () => number;
  /** Margen antes de caducar en el que ya se pide uno nuevo. */
  readonly bufferMs?: number;
  /** Vida supuesta si el relay no manda una caducidad legible. */
  readonly defaultTtlMs?: number;
}

export interface HostTokenSource {
  getToken(): Promise<string | null>;
  /** Fuerza un token nuevo (tras un 401 del servidor). */
  refresh(): Promise<string | null>;
  clear(): void;
}

export function createHostTokenSource(
  fetchToken: () => Promise<RelayTokenResponse | null>,
  options: HostTokenSourceOptions = {}
): HostTokenSource {
  const now = options.now ?? (() => Date.now());
  const bufferMs = options.bufferMs ?? 30_000;
  const defaultTtlMs = options.defaultTtlMs ?? 300_000;

  let guardado: { readonly token: string; readonly expiresAt: number } | null =
    null;
  // Una sola petición en vuelo: dos queries (o dos componentes) que piden a la
  // vez no deben gastar dos llamadas del límite por minuto.
  let enVuelo: Promise<string | null> | null = null;

  const pedir = (): Promise<string | null> => {
    if (enVuelo !== null) return enVuelo;
    enVuelo = fetchToken()
      .then((r) => {
        const token = typeof r?.token === "string" && r.token !== "" ? r.token : null;
        guardado =
          token === null
            ? null
            : {
                token,
                expiresAt:
                  normalizeExpiresAt(r?.expires_at) ?? now() + defaultTtlMs,
              };
        return token;
      })
      .finally(() => {
        enVuelo = null;
      });
    return enVuelo;
  };

  return {
    getToken: () => {
      if (guardado !== null && now() < guardado.expiresAt - bufferMs) {
        return Promise.resolve(guardado.token);
      }
      return pedir();
    },
    refresh: () => {
      guardado = null;
      return pedir();
    },
    clear: () => {
      guardado = null;
    },
  };
}
