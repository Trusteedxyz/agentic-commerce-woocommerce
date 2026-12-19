import type { Locale } from "../../lib/i18n.js";

/** Plantilla `{{clave}}` → valor. */
export const fill = (
  template: string,
  vars: Readonly<Record<string, string | number>>
): string =>
  Object.entries(vars).reduce(
    (acc, [key, value]) => acc.split(`{{${key}}}`).join(String(value)),
    template
  );

/** Fecha y hora en el idioma del SPA, siempre rotulada UTC. */
export const formatUtc = (iso: string, locale: Locale): string => {
  try {
    const text = new Intl.DateTimeFormat(locale, {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "UTC",
    }).format(new Date(iso));
    return `${text} UTC`;
  } catch {
    return iso;
  }
};

/** «hace 3 minutos» / «3 minutes ago», en el idioma del SPA. */
export const relativeAge = (
  iso: string,
  nowMs: number,
  locale: Locale
): string | null => {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;
  const seconds = Math.max(0, Math.round((nowMs - then) / 1000));
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (seconds < 60) return rtf.format(0, "second");
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return rtf.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return rtf.format(-hours, "hour");
  return rtf.format(-Math.floor(hours / 24), "day");
};

export const formatMoney = (
  amount: string,
  currency: string,
  locale: Locale
): string => {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
    }).format(Number(amount));
  } catch {
    return `${amount} ${currency}`;
  }
};

/** Inicio (UTC) del día de hace `days` días, en ISO 8601. */
export const utcDayStartIso = (nowMs: number, days: number): string => {
  const d = new Date(nowMs - days * 86_400_000);
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  ).toISOString();
};
