/**
 * F1.8 — async Shopify Standard Taxonomy picker for the `taxonomy-select` rule
 * param (R003 allowlist / R012 blocklist, fine-grained e.g. "Sneakers").
 *
 * Debounced type-ahead → `/v1/embed/merchant/taxonomy/search` (injected as
 * `searchTaxonomy` so the component stays API-agnostic and testable). Selected
 * nodes are stored as GIDs and shown as removable chips with their display
 * name. The merchant never types a slug.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";

export interface TaxonomyOption {
  readonly id: string;
  readonly name: string;
}

interface Props {
  readonly value: string[];
  readonly onChange: (next: string[]) => void;
  readonly searchTaxonomy: (query: string) => Promise<TaxonomyOption[]>;
  readonly disabled?: boolean;
  readonly debounceMs?: number;
  readonly placeholder?: string;
  /**
   * Localized "Remove {{name}}" template for the chip remove button aria-label.
   * `{{name}}` is replaced with the chip's display name. Callers should pass a
   * localized string; falls back to English when omitted.
   */
  readonly removeLabel?: string;
}

export const TaxonomySelect: React.FC<Props> = ({
  value,
  onChange,
  searchTaxonomy,
  disabled,
  debounceMs = 300,
  // English defaults — callers (RuleParamsEditor) pass localized strings.
  placeholder = "Search category…",
  removeLabel = "Remove {{name}}",
}) => {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<TaxonomyOption[]>([]);
  const [loading, setLoading] = useState(false);
  // Remember names for selected GIDs so chips stay labelled after the result
  // list changes.
  const [names, setNames] = useState<Record<string, string>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    const q = term.trim();
    if (q === "") {
      setResults([]);
      return;
    }
    timer.current = setTimeout(() => {
      setLoading(true);
      searchTaxonomy(q)
        .then((r) => setResults(r))
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, debounceMs);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [term, debounceMs, searchTaxonomy]);

  const add = useCallback(
    (opt: TaxonomyOption) => {
      if (value.includes(opt.id)) return;
      setNames((n) => ({ ...n, [opt.id]: opt.name }));
      onChange([...value, opt.id]);
      setTerm("");
      setResults([]);
    },
    [value, onChange]
  );

  const remove = useCallback(
    (id: string) => onChange(value.filter((v) => v !== id)),
    [value, onChange]
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {value.map((id) => (
          <span
            key={id}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "2px 8px",
              background: "#e6f0ff",
              border: "1px solid #b3d1ff",
              borderRadius: 12,
              fontSize: 12,
            }}
          >
            {names[id] ?? id}
            <button
              type="button"
              aria-label={removeLabel.replace("{{name}}", names[id] ?? id)}
              disabled={disabled}
              onClick={() => remove(id)}
              style={{
                border: "none",
                background: "transparent",
                cursor: "pointer",
                fontSize: 14,
                lineHeight: 1,
              }}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <input
        type="text"
        role="combobox"
        aria-expanded={results.length > 0}
        aria-label={placeholder}
        value={term}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => setTerm(e.target.value)}
        style={{ width: 320 }}
      />
      {loading ? <small style={{ color: "#666" }}>…</small> : null}
      {results.length > 0 ? (
        <ul
          role="listbox"
          style={{
            listStyle: "none",
            margin: 0,
            padding: 4,
            border: "1px solid #c3c4c7",
            borderRadius: 4,
            maxWidth: 320,
            maxHeight: 180,
            overflowY: "auto",
          }}
        >
          {results.map((opt) => (
            <li key={opt.id}>
              <button
                type="button"
                role="option"
                aria-selected={value.includes(opt.id)}
                disabled={disabled}
                onClick={() => add(opt)}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  border: "none",
                  background: "transparent",
                  padding: "4px 6px",
                  cursor: "pointer",
                }}
              >
                {opt.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
};
