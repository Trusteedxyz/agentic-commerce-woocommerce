/**
 * Herramientas MCP que sirve la tienda — contrato del panel embebido.
 *
 * `GET /v1/embed/merchant/mcp-tools` · `PUT /v1/embed/merchant/mcp-tools`
 *
 * POR QUÉ LA API MANDA EL CATÁLOGO Y NO LO TRAE EL PANEL. El bundle de la SPA
 * no depende de `@agenticmcpstores/shared` a propósito (ver
 * `admin-spa/src/lib/ruleParams.ts`), así que no puede leer el registro de
 * buckets. Pero además no debería: los plugins se distribuyen aparte de la API
 * y se actualizan cuando el comerciante quiere. Si el catálogo viajara dentro
 * del bundle, cada herramienta nueva exigiría publicar cuatro plugins y esperar
 * a que los instalen; con el catálogo servido, el panel se entera solo.
 *
 * LA DISTINCIÓN QUE ESTE CONTRATO TIENE QUE CONSERVAR, porque es la que hace
 * útil al panel: `enabledTools` es `null` cuando el comerciante NUNCA ha
 * guardado una lista. No es lo mismo que `[]`. Sin lista propia el servidor
 * sirve `defaultTools` —doce de las cuarenta y ocho— y eso lo decide nuestro
 * código, no él. La sonda C1 del panel de preparación cuenta como incoherencia
 * nuestra justo ese caso, así que aplanar `null` a `[]` en cualquier capa
 * convertiría un default de plataforma en una decisión del comerciante.
 */
import { z } from "zod";

/** Una herramienta del catálogo público, tal como la ve el comerciante. */
export const MerchantMcpToolSchema = z.object({
  toolName: z.string(),
  bucket: z.enum(["discovery", "customer", "checkout"]),
  /**
   * Bandera de la tienda que la factoría exige ADEMÁS de estar en la lista.
   * Ausente en casi todas. Cuando está, marcar la casilla NO basta — y el panel
   * tiene que decirlo, o promete algo que no va a pasar.
   */
  requiresStoreFlag: z.string().optional(),
});

export const MerchantMcpToolsSchema = z.object({
  /** Catálogo servible completo, derivado del SSOT de buckets en la API. */
  catalog: z.array(MerchantMcpToolSchema),
  /** Lo que sirve una tienda que no ha configurado nada. */
  defaultTools: z.array(z.string()),
  /** `null` = nunca guardó lista propia. Ver la cabecera: no es `[]`. */
  enabledTools: z.array(z.string()).nullable(),
});

export const UpdateMerchantMcpToolsSchema = z
  .object({
    /**
     * Lista completa, no un delta: lo que no venga deja de servirse. Se admite
     * vacía porque «no quiero servir nada» es una postura legítima, y el panel
     * avisa de lo que implica.
     */
    enabledTools: z.array(z.string()),
  })
  .strict();
