/**
 * Clasificación sonda de coherencia → categoría de remediación.
 *
 * Compartida entre las DOS superficies que muestran el snapshot de
 * `GET /v1/embed/agent-readiness/overview` — la app de Shopify
 * (`apps/shopify-admin`, React Router `<Link>`) y la SPA embebida en
 * WooCommerce/PrestaShop/Odoo/Magento (`admin-spa`,
 * `TrusteedEmbed.navigateSection`) — para que ambas clasifiquen la MISMA
 * sonda de la MISMA forma. Deliberadamente NO incluye el destino final del
 * enlace (ruta interna, URL externa): eso depende del host, y los dos no
 * comparten mecanismo de navegación. Cada consumidor traduce la categoría a
 * su propio enlace.
 *
 * Verificado leyendo el código real de cada sonda en
 * `apps/api/src/services/agent-readiness/coherence/`: buena parte de ellas NO
 * tiene ningún control de comerciante hoy (leen tablas Prisma internas o
 * llaman endpoints generados en runtime, sin ningún ajuste que el comerciante
 * pueda tocar); esas caen en `technical`. Deliberadamente sin cifra: la lista
 * de sondas crece, y una cuenta escrita a mano en un comentario envejece sin
 * que nada avise — el reparto exacto se lee del mapa de abajo.
 *
 * TODA sonda del catálogo debe tener entrada EXPLÍCITA en el mapa. Lo ata el
 * gate `apps/api/src/services/agent-readiness/__tests__/
 * remediation-kind-coverage.test.ts`, porque el `??` de `remediationKindFor`
 * no distingue «decidimos que es técnica» de «se añadió una sonda y nadie miró
 * el mapa»: así estuvo C17 desde que se creó.
 */

export const RemediationKind = {
  /** C7/C8/C10 — tabla `merchantTrustRule`. Ambas apps tienen una página de
   * reglas propia que la edita (Shopify: `/app/merchant/rules`; SPA:
   * sección `mis-reglas`) — mismo `ruleCode` R043 en las dos. */
  MERCHANT_RULES: "merchant_rules",
  /** C15 — tabla `verifiedCredentialRecord`. Sin equivalente interno en
   * ninguna de las dos apps hoy; sólo el panel externo de Trusteed
   * (`apps/dashboard/.../verification`). */
  VERIFICATION: "verification",
  /** C5/C16 — `Store.returnWindowDays` / `Store.shippingEstimateDays`. Sin
   * equivalente interno en ninguna de las dos apps hoy; sólo el panel
   * externo de Trusteed (`apps/dashboard/.../stores/[slug]`). */
  STORE_POLICY: "store_policy",
  /** C3/C4 — se corrige en la propia plataforma del comerciante (Shopify,
   * WooCommerce…), no en ningún panel de Trusteed. Sin enlace posible: es un
   * dato suyo, no nuestro. */
  MERCHANT_PLATFORM: "merchant_platform",
  /** C1,C2,C6,C9,C11,C12,C13,C14,C17 — sin ningún control de comerciante hoy
   * en ninguna superficie.
   *
   * C17 está aquí por decisión, no por descarte: su fallo típico es que el
   * endpoint que NOSOTROS publicamos para esa tienda conteste «Store not
   * found» (dos despliegues sobre bases distintas). Es una avería nuestra de
   * despliegue —`scope: "platform"` en el catálogo—, así que no cabe en
   * `merchant_platform`, que manda al comerciante a SU tienda a corregir algo
   * suyo. Aquí no hay nada suyo que corregir. */
  TECHNICAL: "technical",
} as const;

export type RemediationKindValue =
  (typeof RemediationKind)[keyof typeof RemediationKind];

const PROBE_REMEDIATION_KIND: Readonly<Record<string, RemediationKindValue>> =
  Object.freeze({
    C1: RemediationKind.TECHNICAL,
    C2: RemediationKind.TECHNICAL,
    C3: RemediationKind.MERCHANT_PLATFORM,
    C4: RemediationKind.MERCHANT_PLATFORM,
    C5: RemediationKind.STORE_POLICY,
    C6: RemediationKind.TECHNICAL,
    C7: RemediationKind.MERCHANT_RULES,
    C8: RemediationKind.MERCHANT_RULES,
    C9: RemediationKind.TECHNICAL,
    C10: RemediationKind.MERCHANT_RULES,
    C11: RemediationKind.TECHNICAL,
    C12: RemediationKind.TECHNICAL,
    C13: RemediationKind.TECHNICAL,
    C14: RemediationKind.TECHNICAL,
    C15: RemediationKind.VERIFICATION,
    C16: RemediationKind.STORE_POLICY,
    C17: RemediationKind.TECHNICAL,
  });

/**
 * El `??` NO es el sitio donde clasificar una sonda: existe para lo que ni
 * siquiera es una sonda. Los findings derivados del tráfico observado llegan
 * con identificadores propios (`tool-<nombre>`, ver `build-findings.ts`), y sin
 * la rama por defecto el panel se quedaría sin texto de remediación. Para las
 * sondas del catálogo el fallback es inalcanzable, y así lo mantiene el gate
 * citado en la cabecera.
 */
export function remediationKindFor(
  probeId: string,
  observedCode?: string
): RemediationKindValue {
  // C14 solo-plugin: el hallazgo dice «tu plugin no nos ha avisado», y eso lo
  // arregla quien lo reactiva o reconecta. Clasificarlo `technical` le decía
  // «ajuste de la plataforma, ya lo tenemos identificado» a quien tiene el
  // plugin apagado.
  if (probeId === "C14" && observedCode === "c14.observed.stale_push") {
    return RemediationKind.MERCHANT_PLATFORM;
  }
  return PROBE_REMEDIATION_KIND[probeId] ?? RemediationKind.TECHNICAL;
}
