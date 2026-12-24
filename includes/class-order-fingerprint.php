<?php
/**
 * Huella de lo que se evaluó en un pedido permitido.
 *
 * @package Trusteed
 */

// Prevent direct access.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Resumen irreversible (solo el hash, nunca los datos) de lo que las reglas miraron al permitir un pedido: dirección
 * de envío y de facturación completas (con calle), método de pago, importe, moneda y líneas. Si el pedido llega a la
 * página de pago con otra huella, se evalúa de nuevo.
 */
final class Trusteed_Order_Fingerprint {

	/** Huella del pedido en el momento de permitirlo. */
	const META_FINGERPRINT = '_trusteed_eval_fingerprint';

	/** `1` si quien hizo el pedido fue un agente, `0` si fue una persona. */
	const META_AGENTIC = '_trusteed_eval_agentic';

	/** Número del pedido al que pertenece la huella: copiada a otro pedido (extensiones que duplican pedidos), no vale. */
	const META_ORDER_ID = '_trusteed_eval_order';

	/** `no_method`: huella sin el método de pago (pedidos que crea Trusteed: el comprador elige el método después). */
	const META_SCOPE = '_trusteed_eval_scope';

	const ADDRESS_FIELDS = array( 'first_name', 'last_name', 'company', 'address_1', 'address_2', 'city', 'state', 'postcode', 'country' );

	/**
	 * @param object      $order          Pedido de WooCommerce.
	 * @param string|null $payment_method Método de pago a usar en lugar del guardado en el pedido.
	 */
	public static function compute( $order, ?string $payment_method = null, bool $with_method = true ): string {
		$method = null !== $payment_method && '' !== $payment_method ? $payment_method : (string) $order->get_payment_method();
		$method = $with_method ? $method : '';
		$lines  = array();
		foreach ( $order->get_items() as $item ) {
			$lines[] = array(
				(int) $item->get_product_id(),
				method_exists( $item, 'get_variation_id' ) ? (int) $item->get_variation_id() : 0,
				(int) $item->get_quantity(),
				(string) $item->get_subtotal(),
			);
		}
		sort( $lines );
		$data = array(
			'shipping' => self::address( $order, 'shipping' ),
			'billing'  => self::address( $order, 'billing' ),
			'method'   => strtolower( trim( $method ) ),
			'total'    => number_format( (float) $order->get_total(), 2, '.', '' ),
			'currency' => strtoupper( (string) $order->get_currency() ),
			'lines'    => $lines,
		);
		return hash( 'sha256', (string) wp_json_encode( $data ) );
	}

	/** ¿La huella guardada pertenece a este pedido? Una copiada de otro cuenta como «sin huella». */
	public static function belongs_to( $order ): bool {
		return method_exists( $order, 'get_id' ) && (string) $order->get_meta( self::META_ORDER_ID, true ) === (string) $order->get_id();
	}

	/** @return array<int,string> */
	private static function address( $order, string $type ): array {
		$all = method_exists( $order, 'get_address' ) ? (array) $order->get_address( $type ) : array();
		$out = array();
		foreach ( self::ADDRESS_FIELDS as $field ) {
			$out[] = strtolower( trim( (string) ( $all[ $field ] ?? '' ) ) );
		}
		return $out;
	}
}
