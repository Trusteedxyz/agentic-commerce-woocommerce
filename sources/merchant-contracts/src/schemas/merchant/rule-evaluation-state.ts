/**
 * Estado de evaluación de una regla, para los paneles de reglas del comerciante.
 *
 * Vive aquí, junto al esquema del que se deriva, porque hay DOS paneles que lo
 * necesitan y no comparten código de UI: la SPA embebida
 * (WooCommerce/PrestaShop/Magento/Odoo) y la app de Shopify. Dos copias de esta
 * decisión divergirían, y el mismo comerciante vería un estado distinto según
 * la plataforma.
 *
 * Tres estados que es fácil confundir en dos:
 *
 *   - `not_measured`  : no tenemos el dato (la consulta no ha cargado, ha
 *                       fallado, o la API todavía no publica `allowedCount`).
 *   - `not_evaluated` : tenemos el dato y la regla no aparece — no se evaluó
 *                       ni una vez en la ventana.
 *   - `evaluated`     : se evaluó N veces; `blocked` de ellas bloquearon.
 *
 * Antes sólo se pintaba insignia con `blockedCount > 0`, así que «evaluada 400
 * veces sin bloquear» y «nunca evaluada» se veían igual: en blanco. Y un fallo
 * de la consulta dejaba TODAS las reglas en ese hueco, que se lee como «aquí no
 * pasa nada».
 */

export interface RuleStatRow {
  readonly blockedCount?: number;
  readonly failOpenCount?: number;
  readonly allowedCount?: number;
  /** La regla actuó en modo observe: habría bloqueado y no lo hizo. */
  readonly observedCount?: number;
  /** Operaciones esperando confirmación de una persona. */
  readonly pendingConfirmationCount?: number;
}

export type RuleEvaluationState =
  | { readonly kind: "not_measured" }
  | { readonly kind: "not_evaluated" }
  | {
      readonly kind: "evaluated";
      readonly evaluations: number;
      readonly blocked: number;
      /**
       * Actuaciones que NO bloquearon porque la regla está en observe. Es la
       * cifra que dice «esto es lo que pasaría si la activas», y por eso se
       * expone aparte en vez de sumarse a `blocked`.
       */
      readonly observed: number;
      /** Ni pasó ni se rechazó: espera a una persona. */
      readonly pendingConfirmation: number;
    };

export function resolveRuleEvaluationState(input: {
  /** `true` sólo si la consulta de estadísticas terminó CON ÉXITO. */
  readonly statsLoaded: boolean;
  readonly stat: RuleStatRow | null;
}): RuleEvaluationState {
  if (!input.statsLoaded) return { kind: "not_measured" };
  if (input.stat === null) return { kind: "not_evaluated" };

  const {
    blockedCount = 0,
    failOpenCount = 0,
    allowedCount,
    observedCount = 0,
    pendingConfirmationCount = 0,
  } = input.stat;

  // Sin `allowedCount` no se puede dar un total: la partición «permitidas» es
  // justo la que falta. Un 0 inventado convertiría «no lo sé» en un número.
  //
  // `observedCount` y `pendingConfirmationCount` sí admiten default 0: una API
  // que no los publica es una API anterior a que esos cubos existieran, y
  // entonces esas filas caían en NINGÚN contador — el total sin ellas es el
  // mismo que daba antes, no uno inventado.
  if (allowedCount === undefined) return { kind: "not_measured" };

  return {
    kind: "evaluated",
    evaluations:
      blockedCount +
      failOpenCount +
      allowedCount +
      observedCount +
      pendingConfirmationCount,
    blocked: blockedCount,
    observed: observedCount,
    pendingConfirmation: pendingConfirmationCount,
  };
}
