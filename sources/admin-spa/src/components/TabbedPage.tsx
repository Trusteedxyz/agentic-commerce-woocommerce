import React, { useCallback, useEffect, useRef, useState } from "react";

export interface TabDef<Id extends string> {
  readonly id: Id;
  readonly label: string;
}

interface TabbedPageProps<Id extends string> {
  readonly title: string;
  readonly ariaLabel: string;
  readonly tabs: readonly TabDef<Id>[];
  /** Pestaña pedida por quien abre la página (alias de sección); gana al hash. */
  readonly initialTab?: string;
  readonly idPrefix: string;
  readonly render: (tab: Id) => React.ReactNode;
}

/**
 * Página padre con pestañas, con el patrón de Merchant Center: `role="tablist"`,
 * estado en el hash de la URL y teclado completo (flechas, Inicio, Fin; solo la
 * pestaña activa entra en el orden de tabulación).
 */
export function TabbedPage<Id extends string>({
  title,
  ariaLabel,
  tabs,
  initialTab,
  idPrefix,
  render,
}: TabbedPageProps<Id>): React.ReactElement {
  const ids = tabs.map((tab) => tab.id);
  const fallback = ids[0] as Id;
  const toTab = useCallback(
    (raw: string | undefined): Id | undefined => ids.find((id) => id === raw),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ids.join("|")]
  );

  const [active, setActive] = useState<Id>(
    () => toTab(initialTab) ?? toTab(window.location.hash.slice(1)) ?? fallback
  );
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const onHash = (): void => {
      const next = toTab(window.location.hash.slice(1));
      if (next !== undefined) setActive(next);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [toTab]);

  const select = useCallback((id: Id, focus: boolean): void => {
    setActive(id);
    window.history.replaceState(null, "", `#${id}`);
    if (focus) buttons.current[id]?.focus();
  }, []);

  const onKeyDown = (e: React.KeyboardEvent, index: number): void => {
    const last = tabs.length - 1;
    const target =
      e.key === "ArrowRight"
        ? index === last
          ? 0
          : index + 1
        : e.key === "ArrowLeft"
          ? index === 0
            ? last
            : index - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (target === null) return;
    e.preventDefault();
    const next = tabs[target];
    if (next !== undefined) select(next.id, true);
  };

  return (
    <div className="max-w-6xl">
      <h1 className="mb-2 px-6 pt-6 text-xl font-semibold text-gray-900">
        {title}
      </h1>
      <div
        className="mx-6 flex flex-wrap border-b border-gray-300"
        role="tablist"
        aria-label={ariaLabel}
      >
        {tabs.map((tab, index) => {
          const selected = active === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                buttons.current[tab.id] = el;
              }}
              type="button"
              role="tab"
              id={`${idPrefix}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${idPrefix}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(tab.id, false)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={`min-h-[44px] px-5 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green-700 ${
                selected
                  ? "border-b-2 border-green-700 text-green-800"
                  : "text-gray-700 hover:text-gray-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`${idPrefix}-panel-${active}`}
        aria-labelledby={`${idPrefix}-tab-${active}`}
      >
        {render(active)}
      </div>
    </div>
  );
}
