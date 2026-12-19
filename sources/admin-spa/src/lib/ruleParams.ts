/**
 * Mirror of `apps/api/src/services/enforcement/rule-params.schemas.ts`
 * scoped to the WooCommerce subset shown in MisReglas.
 *
 * Keep in sync. When the backend schema changes, regenerate this table.
 */

import { z } from "zod";

const IsoCountry = z
  .string()
  .trim()
  .length(2)
  .transform((s) => s.toUpperCase());
const PaymentMethod = z
  .string()
  .trim()
  .min(1)
  .transform((s) => s.toLowerCase());
const EmptySchema = z.object({}).strict();

export type RuleParamFieldType =
  | "boolean"
  | "number"
  | "enum"
  | "multiselect"
  | "taxonomy-select"
  | "string-array"
  | "country-array"
  | "payment-method-array";

/**
 * F0.2/F0.3 — canonical risk taxonomy. Mirror of `CANONICAL_CATEGORIES` in
 * `packages/shared/src/enforcement/category-normalizer.ts`. Inlined because the
 * standalone admin-spa bundle does not depend on `@agenticmcpstores/shared`.
 * R003 (`allowedCategories`) and R012 (`categories`) pick from this closed set.
 */
export const CANONICAL_CATEGORIES = [
  "alcohol",
  "tobacco",
  "firearms",
  "pharmaceuticals",
  "adult",
  "gambling",
  "cbd",
  "electronics_high_value",
  "jewelry",
  "crypto",
  "gift_cards",
  "subscriptions",
] as const;

/**
 * QA 2026-06-06 — canonical agent payment-method types offered as a multiselect
 * for R022 (allowed / blocked). Values are lowercase and substring-matched
 * against the cart's payment method by the evaluator.
 */
export const CANONICAL_PAYMENT_METHODS = [
  "card",
  "paypal",
  "crypto",
  "bnpl",
  "klarna",
  "afterpay",
  "bank_transfer",
  "apple_pay",
  "google_pay",
  "gift_card",
] as const;

export interface RuleParamFieldMeta {
  readonly name: string;
  readonly type: RuleParamFieldType;
  readonly labelId: string; // i18n key under `misReglas.params.<RXXX>.<field>.label`
  readonly helpKey?: string; // i18n key for help text
  readonly min?: number;
  readonly max?: number;
  readonly options?: readonly string[]; // for enum
  readonly placeholder?: string;
  readonly dataSource?: "shopify-taxonomy"; // for taxonomy-select
}

export interface RuleParamMeta {
  readonly schema: z.ZodTypeAny;
  readonly fields: readonly RuleParamFieldMeta[];
  /** If true, ENFORCE without at least one of `requiredAnyOf` is rejected by API. */
  readonly requiredAnyOf?: readonly string[];
}

export const RULE_PARAM_META: Readonly<Record<string, RuleParamMeta>> = {
  R001: {
    schema: z
      .object({
        requireAgentId: z.boolean().optional(),
        merchantTier: z.enum(["standard", "high"]).optional(),
        requireVerifiedIdentity: z.boolean().optional(),
      })
      .strict(),
    fields: [
      {
        name: "requireAgentId",
        type: "boolean",
        labelId: "R001.requireAgentId",
      },
      {
        name: "merchantTier",
        type: "enum",
        labelId: "R001.merchantTier",
        options: ["standard", "high"],
      },
      {
        name: "requireVerifiedIdentity",
        type: "boolean",
        labelId: "R001.requireVerifiedIdentity",
        helpKey: "R001.requireVerifiedIdentity.help",
      },
    ],
  },
  R004: {
    schema: z
      .object({
        maxKeyAgeHours: z.number().int().nonnegative().optional(),
      })
      .strict(),
    fields: [
      {
        name: "maxKeyAgeHours",
        type: "number",
        labelId: "R004.maxKeyAgeHours",
        min: 0,
      },
    ],
    requiredAnyOf: ["maxKeyAgeHours"],
  },
  R005: { schema: EmptySchema, fields: [] },
  R007: { schema: EmptySchema, fields: [] },
  R009: {
    schema: z.object({ requireAgentId: z.boolean().optional() }).strict(),
    fields: [
      {
        name: "requireAgentId",
        type: "boolean",
        labelId: "R009.requireAgentId",
      },
    ],
  },
  R010: {
    schema: z
      .object({ minCompletedOrders: z.number().int().min(1).optional() })
      .strict(),
    fields: [
      {
        name: "minCompletedOrders",
        type: "number",
        labelId: "R010.minCompletedOrders",
        min: 1,
      },
    ],
    requiredAnyOf: ["minCompletedOrders"],
  },
  R012: {
    schema: z
      .object({ categories: z.array(z.enum(CANONICAL_CATEGORIES)).optional() })
      .strict(),
    fields: [
      {
        name: "categories",
        type: "multiselect",
        labelId: "R012.categories",
        options: CANONICAL_CATEGORIES,
      },
    ],
    requiredAnyOf: ["categories"],
  },
  R014: {
    schema: z
      .object({
        highRiskCountries: z.array(IsoCountry).optional(),
        maxCancellations: z.number().int().nonnegative().optional(),
        windowDays: z.number().int().positive().optional(),
      })
      .strict(),
    fields: [
      {
        name: "highRiskCountries",
        type: "country-array",
        labelId: "R014.highRiskCountries",
        placeholder: "US, MX",
      },
      {
        name: "maxCancellations",
        type: "number",
        labelId: "R014.maxCancellations",
        min: 0,
      },
      {
        name: "windowDays",
        type: "number",
        labelId: "R014.windowDays",
        min: 1,
      },
    ],
    requiredAnyOf: ["highRiskCountries", "maxCancellations"],
  },
  R015: {
    schema: z
      .object({ maxDeltaBps: z.number().int().nonnegative().optional() })
      .strict(),
    fields: [
      {
        name: "maxDeltaBps",
        type: "number",
        labelId: "R015.maxDeltaBps",
        min: 0,
      },
    ],
    requiredAnyOf: ["maxDeltaBps"],
  },
  R016: {
    schema: z
      .object({ minStock: z.number().int().nonnegative().optional() })
      .strict(),
    fields: [
      {
        name: "minStock",
        type: "number",
        labelId: "R016.minStock",
        min: 0,
      },
    ],
    requiredAnyOf: ["minStock"],
  },
  R018: {
    schema: z
      .object({
        spikeMultiplier: z.number().positive().optional(),
        merchantAvgOrderCents: z.number().int().positive().optional(),
        maxItemCount: z.number().int().positive().optional(),
        maxSingleSkuQty: z.number().int().positive().optional(),
      })
      .strict(),
    fields: [
      {
        name: "spikeMultiplier",
        type: "number",
        labelId: "R018.spikeMultiplier",
        min: 0,
      },
      {
        name: "merchantAvgOrderCents",
        type: "number",
        labelId: "R018.merchantAvgOrderCents",
        min: 1,
      },
      {
        name: "maxItemCount",
        type: "number",
        labelId: "R018.maxItemCount",
        min: 1,
      },
      {
        name: "maxSingleSkuQty",
        type: "number",
        labelId: "R018.maxSingleSkuQty",
        min: 1,
      },
    ],
    requiredAnyOf: ["merchantAvgOrderCents", "maxItemCount", "maxSingleSkuQty"],
  },
  R021: {
    schema: z
      .object({ minCompletedOrders: z.number().int().nonnegative().optional() })
      .strict(),
    fields: [
      {
        name: "minCompletedOrders",
        type: "number",
        labelId: "R021.minCompletedOrders",
        min: 0,
      },
    ],
    requiredAnyOf: ["minCompletedOrders"],
  },
  R022: {
    schema: z
      .object({
        allowedPaymentMethods: z.array(PaymentMethod).optional(),
        blockedPaymentMethods: z.array(PaymentMethod).optional(),
      })
      .strict(),
    fields: [
      {
        name: "allowedPaymentMethods",
        type: "multiselect",
        labelId: "R022.allowedPaymentMethods",
        options: CANONICAL_PAYMENT_METHODS,
      },
      {
        name: "blockedPaymentMethods",
        type: "multiselect",
        labelId: "R022.blockedPaymentMethods",
        options: CANONICAL_PAYMENT_METHODS,
      },
    ],
    requiredAnyOf: ["allowedPaymentMethods", "blockedPaymentMethods"],
  },
  R023: {
    schema: z
      .object({
        windowDays: z.number().int().positive().optional(),
        maxRatio: z.number().min(0).max(1).optional(),
      })
      .strict(),
    fields: [
      {
        name: "windowDays",
        type: "number",
        labelId: "R023.windowDays",
        min: 1,
      },
      {
        name: "maxRatio",
        type: "number",
        labelId: "R023.maxRatio",
        min: 0,
        max: 1,
      },
    ],
    requiredAnyOf: ["maxRatio"],
  },
  R024: {
    schema: z
      .object({
        windowDays: z.number().int().positive().optional(),
        maxDisputes: z.number().int().nonnegative().optional(),
      })
      .strict(),
    fields: [
      {
        name: "windowDays",
        type: "number",
        labelId: "R024.windowDays",
        min: 1,
      },
      {
        name: "maxDisputes",
        type: "number",
        labelId: "R024.maxDisputes",
        min: 0,
      },
    ],
    requiredAnyOf: ["maxDisputes"],
  },
  R025: {
    schema: z
      .object({
        blockPoBox: z.boolean().optional(),
        blockFreightForwarder: z.boolean().optional(),
      })
      .strict(),
    fields: [
      { name: "blockPoBox", type: "boolean", labelId: "R025.blockPoBox" },
      {
        name: "blockFreightForwarder",
        type: "boolean",
        labelId: "R025.blockFreightForwarder",
      },
    ],
  },
  R026: {
    schema: z.object({ requireConsent: z.boolean().optional() }).strict(),
    fields: [
      {
        name: "requireConsent",
        type: "boolean",
        labelId: "R026.requireConsent",
      },
    ],
  },
  R027: {
    schema: z
      .object({
        maxStoredValueCents: z.number().int().nonnegative().optional(),
      })
      .strict(),
    fields: [
      {
        name: "maxStoredValueCents",
        type: "number",
        labelId: "R027.maxStoredValueCents",
        min: 0,
      },
    ],
    requiredAnyOf: ["maxStoredValueCents"],
  },
  R028: {
    schema: z.object({ requirePurchaseOrder: z.boolean().optional() }).strict(),
    fields: [
      {
        name: "requirePurchaseOrder",
        type: "boolean",
        labelId: "R028.requirePurchaseOrder",
      },
    ],
  },
  // ── Agentic Starter Kit (QA 2026-06-06) — WooCommerce-operational ──────────
  R032: {
    schema: z
      .object({ blockedCategoryIds: z.array(z.string()).optional() })
      .strict(),
    fields: [
      {
        name: "blockedCategoryIds",
        type: "multiselect",
        labelId: "R032.blockedCategoryIds",
        options: CANONICAL_CATEGORIES,
      },
    ],
    requiredAnyOf: ["blockedCategoryIds"],
  },
  R034: {
    schema: z.object({ blockedSkus: z.array(z.string()).optional() }).strict(),
    fields: [
      {
        name: "blockedSkus",
        type: "string-array",
        labelId: "R034.blockedSkus",
        placeholder: "SKU-123, SKU-456",
      },
    ],
    requiredAnyOf: ["blockedSkus"],
  },
  R035: {
    schema: z
      .object({ maxCents: z.number().int().positive().optional() })
      .strict(),
    fields: [
      { name: "maxCents", type: "number", labelId: "R035.maxCents", min: 1 },
    ],
    requiredAnyOf: ["maxCents"],
  },
  R036: {
    schema: z
      .object({ maxCentsPerLine: z.number().int().positive().optional() })
      .strict(),
    fields: [
      {
        name: "maxCentsPerLine",
        type: "number",
        labelId: "R036.maxCentsPerLine",
        min: 1,
      },
    ],
    requiredAnyOf: ["maxCentsPerLine"],
  },
  R038: {
    schema: z
      .object({ maxQuantity: z.number().int().positive().optional() })
      .strict(),
    fields: [
      {
        name: "maxQuantity",
        type: "number",
        labelId: "R038.maxQuantity",
        min: 1,
      },
    ],
    requiredAnyOf: ["maxQuantity"],
  },
  R039: {
    schema: z
      .object({ maxPerSku: z.number().int().positive().optional() })
      .strict(),
    fields: [
      { name: "maxPerSku", type: "number", labelId: "R039.maxPerSku", min: 1 },
    ],
    requiredAnyOf: ["maxPerSku"],
  },
  R043: {
    // Enforceable without params (ttlMinutes defaults to 60 service-side).
    // `minCents` — banda por importe (§7.5, casos de uso 2026-08-05): sin ella
    // la regla obliga a aprobar a mano TODO checkout agéntico, también el de
    // 4 €. Mismos límites que el schema del backend
    // (`apps/api/src/services/enforcement/rule-params.schemas.ts`), que es
    // `.strict()`: un campo que aquí exista y allí no sería rechazado al
    // guardar.
    schema: z
      .object({
        ttlMinutes: z.number().int().positive().optional(),
        minCents: z.number().int().min(1).max(10_000_000).optional(),
        // espejo de `RULE_PARAMS_SCHEMAS.R043.buyerPresence`.
        buyerPresence: z.enum(["none", "passkey_over_threshold"]).optional(),
      })
      .strict(),
    fields: [
      {
        name: "ttlMinutes",
        type: "number",
        labelId: "R043.ttlMinutes",
        min: 1,
      },
      {
        name: "minCents",
        type: "number",
        labelId: "R043.minCents",
        min: 1,
      },
      {
        name: "buyerPresence",
        type: "enum",
        labelId: "R043.buyerPresence",
        helpKey: "R043.buyerPresence.help",
        options: ["none", "passkey_over_threshold"],
      },
    ],
  },
  // B3 (2026-10-17) — mismos límites y patrón que `ProviderIdToken` y las listas
  // de R045/R046 del backend (`rule-params.schemas.ts`, `.strict()`).
  R045: {
    schema: z
      .object({
        allowedProviderIds: z
          .array(
            z
              .string()
              .trim()
              .min(1)
              .max(64)
              .regex(/^[a-z0-9_-]+$/)
          )
          .min(1)
          .max(50)
          .optional(),
      })
      .strict(),
    fields: [
      {
        name: "allowedProviderIds",
        type: "string-array",
        labelId: "R045.allowedProviderIds",
        helpKey: "R045.allowedProviderIds.help",
        placeholder: "openai, anthropic",
      },
    ],
    requiredAnyOf: ["allowedProviderIds"],
  },
  R046: {
    schema: z
      .object({
        blockedProviderIds: z
          .array(
            z
              .string()
              .trim()
              .min(1)
              .max(64)
              .regex(/^[a-z0-9_-]+$/)
          )
          .min(1)
          .max(50)
          .optional(),
      })
      .strict(),
    fields: [
      {
        name: "blockedProviderIds",
        type: "string-array",
        labelId: "R046.blockedProviderIds",
        helpKey: "R046.blockedProviderIds.help",
        placeholder: "openai",
      },
    ],
    requiredAnyOf: ["blockedProviderIds"],
  },
  R047: {
    // Ver `R043.minCents`. R047 tenía schema pero no formulario: sus params no
    // se podían tocar desde el panel de los plugins.
    schema: z
      .object({
        channels: z
          .array(z.enum(["email", "sms"]))
          .min(1)
          .max(2)
          .optional(),
        ttlMinutes: z.number().int().positive().optional(),
        minCents: z.number().int().min(1).max(10_000_000).optional(),
      })
      .strict(),
    fields: [
      {
        name: "minCents",
        type: "number",
        labelId: "R047.minCents",
        min: 1,
      },
    ],
  },
  R048: {
    // Enforceable without params (blockedTypes defaults to all 4 digital types).
    schema: z
      .object({
        blockedTypes: z
          .array(
            z.enum(["gift_card", "license_key", "downloadable", "stored_value"])
          )
          .optional(),
      })
      .strict(),
    fields: [
      {
        name: "blockedTypes",
        type: "multiselect",
        labelId: "R048.blockedTypes",
        options: ["gift_card", "license_key", "downloadable", "stored_value"],
      },
    ],
  },
  R063: {
    // Espejo de `RULE_PARAMS_SCHEMAS.R063` (API). `maxPriceDeltaBps` en puntos
    // básicos (500 = 5 %); sin él, ENFORCE se rechaza.
    schema: z
      .object({
        maxPriceDeltaBps: z.number().int().min(0).max(5_000).optional(),
        maxStockShortfall: z.number().int().min(0).max(1_000).optional(),
      })
      .strict(),
    fields: [
      {
        name: "maxPriceDeltaBps",
        type: "number",
        labelId: "R063.maxPriceDeltaBps",
        min: 0,
        max: 5_000,
      },
      {
        name: "maxStockShortfall",
        type: "number",
        labelId: "R063.maxStockShortfall",
        min: 0,
        max: 1_000,
      },
    ],
    requiredAnyOf: ["maxPriceDeltaBps"],
  },
  R070: {
    // Espejo de `RULE_PARAMS_SCHEMAS.R070` (API). `onMissing` por
    // defecto `merchant_approval`; sin parámetros requeridos para activarla.
    schema: z
      .object({
        onMissing: z
          .enum(["merchant_approval", "block"])
          .default("merchant_approval"),
        minCents: z.number().int().min(1).max(10_000_000).optional(),
        minAmountCurrency: z
          .string()
          .trim()
          .regex(/^[A-Za-z]{3}$/, "ISO 4217")
          .transform((s) => s.toUpperCase())
          .optional(),
        ttlMinutes: z.number().int().min(1).max(1_440).optional(),
      })
      .strict(),
    fields: [
      {
        name: "onMissing",
        type: "enum",
        labelId: "R070.onMissing",
        helpKey: "R070.onMissing.help",
        options: ["merchant_approval", "block"],
      },
      {
        name: "minCents",
        type: "number",
        labelId: "R070.minCents",
        min: 1,
      },
      {
        name: "ttlMinutes",
        type: "number",
        labelId: "R070.ttlMinutes",
        min: 1,
      },
      // `minAmountCurrency` no se lista aquí, como en R066/R067/R071.
    ],
  },
  R071: {
    // Espejo de `RULE_PARAMS_SCHEMAS.R071` (API). `onMismatch` por
    // defecto `block`; `countInferred` por defecto `true`. No hay parámetro
    // requerido para activarla: el defecto (bloquear) es seguro.
    schema: z
      .object({
        onMismatch: z.enum(["buyer_passkey", "block"]).default("block"),
        countInferred: z.boolean().default(true),
        minCents: z.number().int().min(1).max(10_000_000).optional(),
        minAmountCurrency: z
          .string()
          .trim()
          .regex(/^[A-Za-z]{3}$/, "ISO 4217")
          .transform((s) => s.toUpperCase())
          .optional(),
      })
      .strict(),
    fields: [
      {
        name: "onMismatch",
        type: "enum",
        labelId: "R071.onMismatch",
        options: ["block", "buyer_passkey"],
      },
      {
        name: "countInferred",
        type: "boolean",
        labelId: "R071.countInferred",
      },
      {
        name: "minCents",
        type: "number",
        labelId: "R071.minCents",
        min: 1,
      },
      // `minAmountCurrency` no se lista aquí, como en R066/R067: el selector de
      // moneda llega con la meta en vivo del servidor (lista ISO 4217 completa).
    ],
  },
  R066: {
    // Espejo de `RULE_PARAMS_SCHEMAS.R066` (API). Sin banda, todo checkout de un
    // agente vigilado pasa por revisión del comercio (como R043).
    schema: z
      .object({
        minCents: z.number().int().min(1).max(10_000_000).optional(),
        minAmountCurrency: z
          .string()
          .trim()
          .regex(/^[A-Za-z]{3}$/, "ISO 4217")
          .transform((s) => s.toUpperCase())
          .optional(),
        ttlMinutes: z.number().int().min(1).max(1_440).optional(),
      })
      .strict(),
    fields: [
      {
        name: "minCents",
        type: "number",
        labelId: "R066.minCents",
        min: 1,
      },
      {
        name: "ttlMinutes",
        type: "number",
        labelId: "R066.ttlMinutes",
        min: 1,
      },
    ],
  },
  R067: {
    // Espejo de `RULE_PARAMS_SCHEMAS.R067` (API). Sin banda, todo checkout con
    // envío estimado pasa por revisión del comercio (como R066).
    schema: z
      .object({
        minCents: z.number().int().min(1).max(10_000_000).optional(),
        minAmountCurrency: z
          .string()
          .trim()
          .regex(/^[A-Za-z]{3}$/, "ISO 4217")
          .transform((s) => s.toUpperCase())
          .optional(),
        ttlMinutes: z.number().int().min(1).max(1_440).optional(),
      })
      .strict(),
    fields: [
      {
        name: "minCents",
        type: "number",
        labelId: "R067.minCents",
        min: 1,
      },
      {
        name: "ttlMinutes",
        type: "number",
        labelId: "R067.ttlMinutes",
        min: 1,
      },
    ],
  },
  R065: {
    // Espejo de `RULE_PARAMS_SCHEMAS.R065` (API): el servidor valida además
    // contra la lista ISO 4217 vigente. Sin lista, ENFORCE se rechaza.
    schema: z
      .object({
        allowedCurrencies: z
          .array(
            z
              .string()
              .trim()
              .regex(/^[A-Za-z]{3}$/, "ISO 4217")
              .transform((s) => s.toUpperCase())
          )
          .min(1)
          .max(20)
          .optional(),
      })
      .strict(),
    fields: [
      {
        name: "allowedCurrencies",
        type: "string-array",
        labelId: "R065.allowedCurrencies",
        placeholder: "EUR, USD",
      },
    ],
    requiredAnyOf: ["allowedCurrencies"],
  },
};

const RULE_CODE_RE = /^(R\d{3})/;

export function getRuleParamMeta(ruleCode: string): RuleParamMeta | null {
  const match = RULE_CODE_RE.exec(ruleCode.trim().toUpperCase());
  if (!match) return null;
  const prefix = match[1];
  return RULE_PARAM_META[prefix] ?? null;
}

export interface ParamsEnforceCheck {
  readonly ok: boolean;
  readonly requiredAnyOf?: readonly string[];
}

export function checkEnforceableParams(
  ruleCode: string,
  params: Record<string, unknown> | undefined | null
): ParamsEnforceCheck {
  const meta = getRuleParamMeta(ruleCode);
  if (!meta || !meta.requiredAnyOf) return { ok: true };
  const present = meta.requiredAnyOf.some((field) => {
    const v = params?.[field];
    if (v === undefined || v === null) return false;
    if (Array.isArray(v)) return v.length > 0;
    if (typeof v === "string") return v.trim().length > 0;
    return true;
  });
  return present
    ? { ok: true }
    : { ok: false, requiredAnyOf: meta.requiredAnyOf };
}

/** Etiquetas visibles de los parámetros; el id interno solo si no hay traducción. */
export function paramLabels(
  meta: RuleParamMeta | null | undefined,
  names: readonly string[],
  labels: Readonly<Record<string, string>>
): string[] {
  return names.map((n) => {
    const key = meta?.fields.find((f) => f.name === n)?.labelId;
    return (key !== undefined ? labels[key] : undefined) ?? n;
  });
}

/**
 * Valor que aplica el evaluador cuando un campo booleano FALTA, para los que es
 * «sí» (verificado en `packages/shared/src/enforcement/rule-catalog.ts`:
 * `?? true` en R001/R009/R025, `=== false → PASS` en R002/R013/R026/R028).
 * La meta en vivo no trae defaults; sin esto una casilla ausente se pintaba
 * desmarcada aunque la regla la aplicara. Clave: `Rxxx.campo`.
 */
export const BOOLEAN_DEFAULTS: Readonly<Record<string, boolean>> = {
  "R001.requireAgentId": true,
  "R002.requireValidSignature": true,
  "R009.requireAgentId": true,
  "R013.disallowFinalSaleMismatch": true,
  "R025.blockPoBox": true,
  "R025.blockFreightForwarder": true,
  "R026.requireConsent": true,
  "R028.requirePurchaseOrder": true,
};
