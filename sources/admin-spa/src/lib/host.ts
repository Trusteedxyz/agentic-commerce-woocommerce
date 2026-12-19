/**
 * Detección del host del panel. WordPress inyecta `window.__AMCP_CONFIG__` con
 * `restRoot` (mismo criterio que `WooPlatformSync`); PrestaShop, Magento y Odoo
 * no lo definen.
 */
export const isWordPressHost = (): boolean => {
  try {
    const cfg = (
      window as unknown as { __AMCP_CONFIG__?: { restRoot?: string } }
    ).__AMCP_CONFIG__;
    return Boolean(cfg?.restRoot);
  } catch {
    return false;
  }
};
