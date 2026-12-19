/** IIFE entry: lee la config que inyecta el plugin y monta las tools de checkout. */
import {
  mountCheckoutTools,
  type CheckoutToolsConfig,
} from "./modules/checkout-tools.js";

const cfg = (
  window as unknown as { __trusteedCheckoutTools?: CheckoutToolsConfig }
).__trusteedCheckoutTools;
if (cfg) mountCheckoutTools(cfg);
