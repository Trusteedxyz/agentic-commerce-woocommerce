/**
 * Navegación entre secciones del SPA, igual para todos los hosts.
 *
 * Los hosts embebidos (PrestaShop, Magento, Odoo) exponen
 * `TrusteedEmbed.navigateSection` y se cambia de sección sin recargar. En
 * WordPress no hay router propio: se cae a la URL `?page=amcp-<sección>`.
 * Los ids de sección son contrato con los hosts: no se renombran.
 */
export const navigate = (section: string, hash?: string): void => {
  const embed = (
    window as unknown as {
      TrusteedEmbed?: {
        navigateSection?: (s: string, hash?: string) => void;
      };
    }
  ).TrusteedEmbed;
  if (embed?.navigateSection) {
    // La pestaña de una página (p. ej. «Mis ventas» → `#aprobaciones`) se lee
    // del hash al montar. Se pasa al App, que lo fija DESPUÉS de limpiar el
    // hash anterior (fijarlo antes lo borraba y abría la pestaña por defecto).
    if (hash === undefined) embed.navigateSection(section);
    else embed.navigateSection(section, hash);
    return;
  }
  const url = new URL(window.location.href);
  url.searchParams.set("page", `amcp-${section}`);
  if (hash !== undefined) url.hash = hash;
  window.location.href = url.toString();
};
