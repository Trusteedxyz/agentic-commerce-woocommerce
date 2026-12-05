<?php
/**
 * AB4 — la nota privada que Trusteed deja en el pedido de agente, para el equipo de pedidos del comercio.
 *
 * Un pedido hecho por un asistente sin contexto se parece a un fraude y se cancela. La nota da CONTEXTO, no una
 * recomendación: la decisión de procesar el pedido es siempre del comercio.
 *
 * Reglas de redacción (acordadas con el análisis de percepción de cliente):
 *  - Empieza por «Trusteed:» (las notas privadas de WooCommerce no muestran autor).
 *  - Dice «aprobación REGISTRADA», nunca «aprobada por el cliente»: el canal no prueba que la diera una persona (ADR-094/111).
 *  - Una frase FIJA por canal conocido; canal desconocido → «Aprobación registrada el <fecha>» a secas.
 *  - NO afirma que se cumplieron las reglas de la tienda: el plugin no distingue «reglas aplicadas y superadas» de «reglas
 *    en observación», «sin reglas activas», «fail-open» o «capa desactivada» (todas devuelven ALLOW), así que esa frase no va.
 *  - Sin DID, sin JWS, sin correo, sin nombre, sin importe y sin enlace a la constancia (entrega pública apagada).
 *
 * Es una clase pura (sin WordPress): el formato de la fecha y el idioma entran por parámetro, para probarla sin WP.
 *
 * @package Trusteed
 * @since   2.5.13
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Trusteed_Agent_Order_Note {

	/** Canales que existen de verdad en `_outOfBandApproval.channel` (apps/api: demo-checkout-approval.routes.ts). */
	public const CHANNEL_BUYER_LINK = 'buyer_email_link';
	public const CHANNEL_DEMO       = 'demo_playground_confirmation';

	/**
	 * Valida la aprobación que llega en el cuerpo firmado de `/paid`. Forma errónea → null (no es un error de la petición:
	 * simplemente no hay nota).
	 *
	 * @param mixed $raw Valor de `approval`.
	 * @return array{channel:string,approved_at:string}|null
	 */
	public static function sanitize_approval( $raw ): ?array {
		if ( ! is_array( $raw ) ) {
			return null;
		}
		$channel = $raw['channel'] ?? null;
		$at      = $raw['approved_at'] ?? null;
		if ( ! is_string( $channel ) || 1 !== preg_match( '/^[a-z][a-z0-9_]{0,63}$/', $channel ) ) {
			return null;
		}
		if ( ! is_string( $at ) || '' === $at || false === strtotime( $at ) ) {
			return null;
		}
		return array(
			'channel'     => $channel,
			'approved_at' => $at,
		);
	}

	/**
	 * Compone el texto con `__()` y el text domain del plugin, como el resto de cadenas visibles; el castellano vive en
	 * languages/trusteed-for-woocommerce-es_ES.po. El idioma lo decide WordPress (el del sitio: la nota se escribe en una
	 * petición REST sin usuario).
	 *
	 * @param array{channel:string,approved_at:string} $approval Aprobación ya validada.
	 * @param string                                   $when     Fecha y hora YA formateadas en la zona horaria de la tienda.
	 * @return string
	 */
	public static function build( array $approval, string $when ): string {
		$line1 = __( "Trusteed: purchase made by an AI assistant on the customer's behalf.", 'trusteed-for-woocommerce' );

		if ( self::CHANNEL_BUYER_LINK === $approval['channel'] ) {
			/* translators: %s: date and time of the recorded approval, in the store's time zone. */
			$line2 = sprintf( __( "Approval recorded on %s, through the buyer's approval link.", 'trusteed-for-woocommerce' ), $when );
		} elseif ( self::CHANNEL_DEMO === $approval['channel'] ) {
			/* translators: %s: date and time of the recorded approval, in the store's time zone. */
			$line2 = sprintf( __( 'Approval recorded on %s, during a Trusteed demonstration (test order).', 'trusteed-for-woocommerce' ), $when );
		} else {
			/* translators: %s: date and time of the recorded approval, in the store's time zone. */
			$line2 = sprintf( __( 'Approval recorded on %s.', 'trusteed-for-woocommerce' ), $when );
		}

		$line3 = __( 'Handle it with your usual criteria; this note only gives you context.', 'trusteed-for-woocommerce' );
		return $line1 . "\n" . $line2 . "\n" . $line3;
	}
}
