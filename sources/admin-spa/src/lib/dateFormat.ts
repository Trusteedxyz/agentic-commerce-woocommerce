import type { Locale } from "./i18n.js";

/**
 * Fecha (y hora) en UTC con el idioma del panel (2.5.4: antes varias pantallas
 * fijaban `es-ES` aunque el panel estuviera en inglés). Por defecto corta con
 * hora; sin sufijo «UTC»: las cabeceras de columna ya lo rotulan.
 */
export const formatUtcDateTime = (
  iso: string,
  locale: Locale,
  style: Intl.DateTimeFormatOptions = { dateStyle: "short", timeStyle: "short" }
): string => {
  try {
    return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-GB", {
      ...style,
      timeZone: "UTC",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
};
