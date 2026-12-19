/** Clases compartidas (Tailwind por defecto, sin colores en línea). */
export const FOCUS =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2";

/** Acción primaria: una sola por pantalla. Objetivo táctil ≥ 44 px. */
export const BTN_PRIMARY = `inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60 ${FOCUS}`;

export const BTN_SECONDARY = `inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-gray-400 bg-white px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-50 ${FOCUS}`;

/** Enlace de texto con el mismo objetivo táctil. */
export const LINK = `inline-flex min-h-[44px] items-center text-sm font-semibold text-green-800 underline underline-offset-2 hover:text-green-900 ${FOCUS}`;

export const SKELETON = "motion-safe:animate-pulse rounded bg-gray-200";
