import React, { useCallback } from "react";
import {
  BOOLEAN_DEFAULTS,
  paramLabels,
  type RuleParamFieldMeta,
  type RuleParamMeta,
} from "../lib/ruleParams.js";
import { useT } from "../lib/i18n.js";
import { TaxonomySelect, type TaxonomyOption } from "./TaxonomySelect.js";

interface Props {
  readonly ruleCode: string;
  readonly value: Record<string, unknown>;
  readonly onChange: (next: Record<string, unknown>) => void;
  readonly disabled?: boolean;
  readonly error?: string | null;
  /**
   * Resolved metadata for this rule (live from `/v1/public/rule-params-meta`
   * or static fallback). Caller is responsible for passing `null` when the
   * meta is missing — the editor will render nothing in that case.
   */
  readonly meta: RuleParamMeta | null;
  /**
   * F1.8 — async Shopify Taxonomy lookup for `taxonomy-select` fields. Injected
   * by the page (wraps apiClient → `/v1/embed/merchant/taxonomy/search`). When
   * absent, taxonomy-select fields degrade to a disabled note.
   */
  readonly searchTaxonomy?: (query: string) => Promise<TaxonomyOption[]>;
}

function parseCsv(input: string): string[] {
  return input
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** Campos de importe: la API los guarda en céntimos, el comerciante los escribe en la moneda de la tienda. */
export const isCentsField = (name: string): boolean => /Cents/.test(name);

const centsToUnits = (cents: number): number => Math.round(cents) / 100;
const unitsToCents = (units: number): number => Math.round(units * 100);

function hasValue(v: unknown): boolean {
  if (v === undefined || v === null) return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "string") return v.trim().length > 0;
  return true;
}

function csvFromArray(value: unknown): string {
  if (!Array.isArray(value)) return "";
  return value.map((v) => String(v)).join(", ");
}

export const RuleParamsEditor: React.FC<Props> = ({
  ruleCode,
  value,
  onChange,
  disabled,
  error,
  meta,
  searchTaxonomy,
}) => {
  // Meta flows in as a prop so callers can switch between live API meta and
  // the static fallback table without RuleParamsEditor caring.
  void ruleCode;
  const t = useT();

  const update = useCallback(
    (field: string, v: unknown) => {
      const next = { ...value };
      if (v === undefined || v === null || v === "") {
        delete next[field];
      } else {
        next[field] = v;
      }
      onChange(next);
    },
    [value, onChange]
  );

  if (!meta || meta.fields.length === 0) return null;

  const paramsI18n =
    (t.misReglas as unknown as { params?: Record<string, string> }).params ??
    {};

  const labelFor = (key: string): string => paramsI18n[key] ?? key;

  const renderField = (f: RuleParamFieldMeta) => {
    const current = value[f.name];
    const inputId = `amcp-param-${ruleCode}-${f.name}`;

    switch (f.type) {
      case "boolean":
        return (
          <label
            key={f.name}
            htmlFor={inputId}
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <input
              id={inputId}
              type="checkbox"
              checked={
                typeof current === "boolean"
                  ? current
                  : (BOOLEAN_DEFAULTS[
                      `${/^R\d+/.exec(ruleCode)?.[0] ?? ruleCode}.${f.name}`
                    ] ?? false)
              }
              disabled={disabled}
              // `false` explícito: borrar el campo haría que el evaluador
              // aplicara su valor por defecto, que en varias reglas es «sí».
              onChange={(e) => update(f.name, e.target.checked)}
            />
            <span>{labelFor(f.labelId)}</span>
          </label>
        );

      case "number": {
        const money = isCentsField(f.name);
        return (
          <label
            key={f.name}
            htmlFor={inputId}
            style={{ display: "flex", flexDirection: "column", gap: 4 }}
          >
            <span>{labelFor(f.labelId)}</span>
            <input
              id={inputId}
              type="number"
              value={
                typeof current === "number"
                  ? money
                    ? centsToUnits(current)
                    : current
                  : ""
              }
              disabled={disabled}
              step={money ? 0.01 : undefined}
              min={money && f.min !== undefined ? f.min / 100 : f.min}
              max={money && f.max !== undefined ? f.max / 100 : f.max}
              placeholder={f.placeholder}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === "") return update(f.name, undefined);
                const n = Number(raw);
                if (Number.isNaN(n)) return;
                update(f.name, money ? unitsToCents(n) : n);
              }}
              style={{ width: 160 }}
            />
          </label>
        );
      }

      case "enum":
        return (
          <label
            key={f.name}
            htmlFor={inputId}
            style={{ display: "flex", flexDirection: "column", gap: 4 }}
          >
            <span>{labelFor(f.labelId)}</span>
            <select
              id={inputId}
              value={typeof current === "string" ? current : ""}
              disabled={disabled}
              onChange={(e) => update(f.name, e.target.value || undefined)}
              style={{ width: 220 }}
            >
              <option value="">—</option>
              {f.options?.map((opt) => (
                <option key={opt} value={opt}>
                  {/* Etiqueta propia por campo (`option.<campo>.<valor>`); sin ella, el valor tal cual. */}
                  {paramsI18n[`option.${f.name}.${opt}`] ?? opt}
                </option>
              ))}
            </select>
            {f.helpKey !== undefined && paramsI18n[f.helpKey] !== undefined && (
              <small style={{ color: "#666" }}>{paramsI18n[f.helpKey]}</small>
            )}
          </label>
        );

      case "taxonomy-select": {
        const selected = Array.isArray(current) ? (current as string[]) : [];
        return (
          <div
            key={f.name}
            style={{ display: "flex", flexDirection: "column", gap: 4 }}
          >
            <span>{labelFor(f.labelId)}</span>
            {searchTaxonomy ? (
              <TaxonomySelect
                value={selected}
                disabled={disabled}
                searchTaxonomy={searchTaxonomy}
                placeholder={t.misReglas.taxonomySearchPlaceholder}
                removeLabel={t.misReglas.taxonomyRemoveLabel}
                onChange={(next) =>
                  update(f.name, next.length > 0 ? next : undefined)
                }
              />
            ) : (
              <small style={{ color: "#b32d2e" }}>
                {(t.misReglas as unknown as { taxonomyUnavailable?: string })
                  .taxonomyUnavailable ??
                  "Taxonomy search unavailable on this platform"}
              </small>
            )}
          </div>
        );
      }

      case "multiselect": {
        const selected = Array.isArray(current) ? (current as string[]) : [];
        const toggle = (opt: string, checked: boolean) => {
          const next = checked
            ? [...selected.filter((s) => s !== opt), opt]
            : selected.filter((s) => s !== opt);
          update(f.name, next.length > 0 ? next : undefined);
        };
        const optionLabelFor = (opt: string): string =>
          paramsI18n[`option.${opt}`] ?? opt;
        return (
          <div
            key={f.name}
            role="group"
            aria-label={labelFor(f.labelId)}
            style={{ display: "flex", flexDirection: "column", gap: 4 }}
          >
            <span>{labelFor(f.labelId)}</span>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                maxWidth: 480,
              }}
            >
              {f.options?.map((opt) => {
                const optId = `${inputId}-${opt}`;
                return (
                  <label
                    key={opt}
                    htmlFor={optId}
                    style={{ display: "flex", alignItems: "center", gap: 4 }}
                  >
                    <input
                      id={optId}
                      type="checkbox"
                      checked={selected.includes(opt)}
                      disabled={disabled}
                      onChange={(e) => toggle(opt, e.target.checked)}
                    />
                    <span>{optionLabelFor(opt)}</span>
                  </label>
                );
              })}
            </div>
          </div>
        );
      }

      case "string-array":
      case "country-array":
      case "payment-method-array":
        return (
          <label
            key={f.name}
            htmlFor={inputId}
            style={{ display: "flex", flexDirection: "column", gap: 4 }}
          >
            <span>{labelFor(f.labelId)}</span>
            <input
              id={inputId}
              type="text"
              value={csvFromArray(current)}
              disabled={disabled}
              placeholder={
                f.placeholder ??
                (t.misReglas as unknown as { paramsCsvPlaceholder?: string })
                  .paramsCsvPlaceholder ??
                "value1, value2"
              }
              onChange={(e) => {
                const arr = parseCsv(e.target.value);
                update(f.name, arr.length > 0 ? arr : undefined);
              }}
              style={{ width: 320 }}
            />
            <small style={{ color: "#666" }}>
              {(t.misReglas as unknown as { paramsCsvHint?: string })
                .paramsCsvHint ?? "Comma-separated values"}
            </small>
            {f.helpKey !== undefined && paramsI18n[f.helpKey] !== undefined && (
              <small style={{ color: "#666" }}>{paramsI18n[f.helpKey]}</small>
            )}
          </label>
        );

      default:
        return null;
    }
  };

  return (
    <div
      style={{
        marginTop: 12,
        padding: 12,
        background: "#f6f7f7",
        border: "1px solid #c3c4c7",
        borderRadius: 4,
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <strong style={{ fontSize: 13 }}>
        {(t.misReglas as unknown as { paramsTitle?: string }).paramsTitle ??
          "Parameters"}
      </strong>
      {meta.fields.map((f) => renderField(f))}
      {meta.requiredAnyOf &&
      !meta.requiredAnyOf.some((name) => hasValue(value[name])) ? (
        <small style={{ color: "#646970" }}>
          {(t.misReglas as unknown as { paramsRequiredHint?: string })
            .paramsRequiredHint ?? "To enable this rule, fill in:"}{" "}
          {paramLabels(meta, meta.requiredAnyOf, paramsI18n).join(" / ")}
        </small>
      ) : null}
      {error ? (
        <div role="alert" style={{ color: "#b32d2e", fontSize: 12 }}>
          {error}
        </div>
      ) : null}
    </div>
  );
};
