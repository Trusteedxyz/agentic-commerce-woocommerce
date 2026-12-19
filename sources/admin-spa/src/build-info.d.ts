/**
 * Constante que `vite.config.ts` inyecta al construir: el marcador con la
 * huella del fuente (A9). Ausente fuera del build (vitest), de ahí el `typeof`
 * de quien la lee.
 */
declare const __AMCP_SPA_SOURCE_MARK__: string | undefined;
