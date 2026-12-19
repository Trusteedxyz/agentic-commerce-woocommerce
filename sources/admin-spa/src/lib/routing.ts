/**
 * Resolución de secciones del SPA.
 *
 * Los ids de sección son contrato con los hosts (WordPress `amcp-*`, tabs de
 * PrestaShop, menú de Magento, Odoo): ninguno se renombra ni desaparece. Lo
 * que cambia es adónde llevan: las pantallas que ahora son pestañas de una
 * página padre se abren dentro de ella, y Merchant Center (que duplicaba
 * Ventas, Agentes y Pagos) redirige a la pantalla propia de cada pestaña.
 */
export type PageSection =
  | "trust-center"
  | "payment-methods"
  | "settings"
  | "merchant-center"
  | "inicio"
  | "mis-ventas"
  | "mis-reglas"
  | "seguridad"
  | "agentes"
  | "agent-readiness";

const SECTIONS: readonly PageSection[] = [
  "trust-center",
  "payment-methods",
  "settings",
  "merchant-center",
  "inicio",
  "mis-ventas",
  "mis-reglas",
  "seguridad",
  "agentes",
  "agent-readiness",
];

/** Un id desconocido cae en «trust-center», como siempre. */
export const resolveSection = (raw: string | undefined): PageSection =>
  SECTIONS.find((s) => s === raw) ?? "trust-center";

export type ConfianzaTab = "resumen" | "preparacion" | "seguridad";
export type AjustesTab = "general" | "checkout" | "cert-nlweb";

/** Pantalla que se pinta de verdad y, si es una página con pestañas, la pestaña. */
export interface Route {
  readonly section: PageSection;
  readonly tab?: ConfianzaTab | AjustesTab;
}

/**
 * Convierte una sección pedida (más el hash de la URL) en la pantalla real.
 * Pura: no toca `window`.
 */
export const resolveRoute = (section: PageSection, hash: string): Route => {
  switch (section) {
    case "agent-readiness":
      return { section: "trust-center", tab: "preparacion" };
    case "seguridad":
      return { section: "trust-center", tab: "seguridad" };
    case "merchant-center":
      // Hashes de las pestañas antiguas de Merchant Center.
      if (hash === "#payments") return { section: "payment-methods" };
      if (hash === "#agents") return { section: "agentes" };
      if (hash === "#checkout") return { section: "settings", tab: "checkout" };
      if (hash === "#cert-nlweb") {
        return { section: "settings", tab: "cert-nlweb" };
      }
      // «#orders» y sin hash (la pestaña por defecto era Pedidos).
      return { section: "mis-ventas" };
    default:
      return { section };
  }
};
