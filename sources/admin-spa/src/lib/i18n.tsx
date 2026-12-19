import React, {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { es } from "../locales/es.js";
import { en } from "../locales/en.js";
import type { Translations } from "../locales/es.js";

type Locale = "es" | "en";

const LOCALES: Record<Locale, Translations> = { es, en };

function detectLocale(): Locale {
  try {
    // Each host injects its own config global with the admin-panel locale:
    //   WooCommerce/WP → __AMCP_CONFIG__         (get_locale())
    //   PrestaShop     → __AMCP_PS_CONFIG__      (Context->language->locale)
    //   Magento        → __AMCP_MAGENTO_CONFIG__ (LocaleResolver->getLocale())
    // Odoo NO define ningún global: su panel OWL lee `user.lang`
    // (`@web/core/user`) y lo pasa por `mount({ locale })`, así que no llega
    // hasta aquí. La versión anterior de este comentario describía un
    // `__AMCP_ODOO_CONFIG__` con `env.lang` que el addon nunca ha definido —
    // ese `env.lang` es del lado Python, no del navegador.
    // navigator.language is the LAST fallback (browser locale, NOT admin panel).
    const w = window as unknown as {
      __AMCP_CONFIG__?: { locale?: string };
      __AMCP_PS_CONFIG__?: { locale?: string };
      __AMCP_MAGENTO_CONFIG__?: { locale?: string };
    };
    const raw =
      w.__AMCP_CONFIG__?.locale ??
      w.__AMCP_PS_CONFIG__?.locale ??
      w.__AMCP_MAGENTO_CONFIG__?.locale ??
      navigator.language ??
      "en";
    const base = raw.split(/[-_]/)[0].toLowerCase();
    return base === "es" ? "es" : "en";
  } catch {
    return "en";
  }
}

/**
 * El idioma resuelto viaja JUNTO a los textos.
 *
 * Antes el contexto sólo llevaba el diccionario y `useLocale()` volvía a
 * llamar a `detectLocale()` por su cuenta. En el único host que fuerza el
 * idioma —PrestaShop, vía `mount({ locale })`— las dos respuestas podían no
 * coincidir: la carcasa salía en el idioma del panel y el diagnóstico en el
 * del navegador, porque `AgentReadiness.tsx` mete `useLocale()` en el
 * parámetro `lang=` de la API y en la clave de caché de React Query.
 */
interface I18nValue {
  readonly locale: Locale;
  readonly t: Translations;
}

const I18nContext = createContext<I18nValue>({ locale: "en", t: en });

export function I18nProvider({
  children,
  locale,
}: {
  children: ReactNode;
  locale?: Locale;
}): React.ReactElement {
  const resolved = locale ?? detectLocale();
  const value = useMemo<I18nValue>(
    () => ({ locale: resolved, t: LOCALES[resolved] }),
    [resolved]
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): Translations {
  return useContext(I18nContext).t;
}

/** El idioma que el proveedor resolvió — el MISMO con el que se pintan los
 * textos, nunca una segunda detección por libre. */
export function useLocale(): Locale {
  return useContext(I18nContext).locale;
}

export type { Translations, Locale };
