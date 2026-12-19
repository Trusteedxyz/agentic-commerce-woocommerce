/**
 * Fetches per-platform rule param metadata from the backend
 * (`GET /api/v1/public/rule-params-meta?platform=…`). Returns a synchronous
 * accessor identical to the static `getRuleParamMeta()` shape.
 *
 * Behaviour:
 *   1. Live fetch with TanStack Query (cached 1h, idle-refetched).
 *   2. On any failure (network down, 4xx/5xx, schema mismatch) the hook falls
 *      back to the static `RULE_PARAM_META` bundled with the plugin so the
 *      editor still renders something usable.
 *   3. Exposes `ruleCodes`: canonical short prefixes of all rules the platform
 *      can enforce (status `ok`). MisReglas filters its CANONICAL_RULE_CODES
 *      against this set to never offer an unsupported rule.
 *
 * Single-source-of-truth: when live data is available it overrides the static
 * mirror; the mirror is kept as a snapshot for offline / first paint.
 */

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient, getActiveEmbedSource } from "./apiClient.js";
import {
  RULE_PARAM_META as STATIC_META,
  type RuleParamMeta,
  type RuleParamFieldType,
} from "./ruleParams.js";

const RuleFieldSchema = z.object({
  name: z.string(),
  type: z.enum([
    "boolean",
    "number",
    "enum",
    "string-array",
    "country-array",
    "payment-method-array",
    // QA 2026-06-06: server meta emits these for category/payment multiselects
    // and the Shopify taxonomy picker. They were missing, so live meta failed
    // Zod parse and the SPA silently fell back to the bundled static meta.
    "multiselect",
    "taxonomy-select",
  ]),
  // `labelKey` is the API wire name; internally the SPA calls it `labelId`.
  labelKey: z.string(),
  helpKey: z.string().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  options: z.array(z.string()).optional(),
  placeholder: z.string().optional(),
});

const RuleMetaEnvelopeSchema = z.object({
  ruleCode: z.string(),
  prefix: z.string(),
  fields: z.array(RuleFieldSchema),
  requiredAnyOf: z.array(z.string()).optional(),
  platformAvailability: z
    .record(z.object({ status: z.string(), reason: z.string().optional() }))
    .nullable()
    .optional(),
});

const MetaResponseSchema = z.object({
  rules: z.array(RuleMetaEnvelopeSchema),
  version: z.number(),
});

export type RuleMetaEnvelope = z.infer<typeof RuleMetaEnvelopeSchema>;

export interface RuleParamsMetaState {
  readonly ready: boolean;
  readonly source: "live" | "fallback";
  readonly ruleCodes: readonly string[];
  /** Prefijos visibles pero solo parciales en esta plataforma. */
  readonly partialPrefixes: readonly string[];
  /** Map keyed by canonical short prefix (`R001`). */
  readonly metaByPrefix: Readonly<Record<string, RuleParamMeta>>;
}

const RULE_CODE_RE = /^(R\d{3})/;

function extractPrefix(code: string): string | null {
  const m = RULE_CODE_RE.exec(code.trim().toUpperCase());
  return m ? m[1]! : null;
}

const SOURCE_TO_PLATFORM: Record<string, string> = {
  "wp-embed": "woocommerce",
  "ps-embed": "prestashop",
  "odoo-embed": "odoo",
  "magento-embed": "magento",
  "shopify-embed": "shopify",
};

function buildFallback(): RuleParamsMetaState {
  return {
    ready: true,
    source: "fallback",
    ruleCodes: Object.keys(STATIC_META),
    partialPrefixes: [],
    metaByPrefix: STATIC_META,
  };
}

function buildLive(
  rules: readonly RuleMetaEnvelope[],
  platform: string
): RuleParamsMetaState {
  const metaByPrefix: Record<string, RuleParamMeta> = {};
  for (const r of rules) {
    metaByPrefix[r.prefix] = {
      schema: STATIC_META[r.prefix]?.schema ?? (undefined as never),
      fields: r.fields.map((f) => ({
        name: f.name,
        type: f.type as RuleParamFieldType,
        labelId: f.labelKey,
        helpKey: f.helpKey,
        min: f.min,
        max: f.max,
        options: f.options,
        placeholder: f.placeholder,
      })),
      requiredAnyOf: r.requiredAnyOf,
    };
  }
  return {
    ready: true,
    source: "live",
    ruleCodes: rules.map((r) => r.prefix),
    partialPrefixes: rules
      .filter((r) => r.platformAvailability?.[platform]?.status === "partial")
      .map((r) => r.prefix),
    metaByPrefix,
  };
}

export function useRuleParamsMeta(): RuleParamsMetaState {
  const source = getActiveEmbedSource();
  const platform = SOURCE_TO_PLATFORM[source] ?? "woocommerce";

  const query = useQuery({
    queryKey: ["rule-params-meta", platform],
    queryFn: () =>
      apiClient.get(
        `/v1/public/rule-params-meta?platform=${encodeURIComponent(platform)}`,
        MetaResponseSchema
      ) as Promise<z.infer<typeof MetaResponseSchema>>,
    staleTime: 60 * 60 * 1000, // 1h
    gcTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });

  // Live data only "wins" when it actually returned at least one rule —
  // otherwise (unrecognized platform on backend, empty filter result) we keep
  // the static fallback so the editor still has something to render.
  if (
    query.data &&
    Array.isArray(query.data.rules) &&
    query.data.rules.length > 0
  ) {
    return buildLive(query.data.rules, platform);
  }
  return buildFallback();
}

export function getMetaByCode(
  state: RuleParamsMetaState,
  ruleCode: string
): RuleParamMeta | null {
  const prefix = extractPrefix(ruleCode);
  if (!prefix) return null;
  return state.metaByPrefix[prefix] ?? null;
}

export function checkEnforceableParamsFromState(
  state: RuleParamsMetaState,
  ruleCode: string,
  params: Record<string, unknown> | undefined | null
): { ok: boolean; requiredAnyOf?: readonly string[] } {
  const meta = getMetaByCode(state, ruleCode);
  if (!meta?.requiredAnyOf) return { ok: true };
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
