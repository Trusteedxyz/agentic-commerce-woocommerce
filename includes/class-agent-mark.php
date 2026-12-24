<?php
/**
 * Marca de agente en la sesión de WooCommerce: guarda la hora de la última señal y caduca a los 30 minutos.
 *
 * @package Trusteed
 */

// Prevent direct access.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * La marca no se gasta al comprar ni con las actualizaciones del checkout de bloques: solo caduca. Cuenta desde la
 * última señal de agente (abrir el enlace marcado, usar una herramienta WebMCP, un token o una firma de agente),
 * nunca desde una página vista ni desde un intento rechazado.
 */
class Trusteed_Agent_Mark {

	/** Segundos de vida desde la última señal. */
	const TTL = 1800;

	/** Solo para pruebas: reloj simulado (unix). */
	public static ?int $now_override = null;

	public static function now(): int {
		return self::$now_override ?? time();
	}

	/** Anota una señal de agente ahora. */
	public static function stamp( $session, string $key ): void {
		if ( is_object( $session ) ) {
			$session->set( $key, self::now() );
		}
	}

	/**
	 * ¿La marca sigue vigente? Una marca antigua (`'1'`, sin hora) cuenta como puesta en este momento, una sola
	 * vez, y desde ahí caduca. Una caducada se borra.
	 */
	public static function is_active( $session, string $key ): bool {
		if ( ! is_object( $session ) ) {
			return false;
		}
		$value = $session->get( $key );
		if ( null === $value || '' === $value || false === $value ) {
			return false;
		}
		if ( is_int( $value ) || ( is_string( $value ) && ctype_digit( $value ) && strlen( $value ) >= 9 ) ) {
			$at = min( (int) $value, self::now() );
			if ( self::now() - $at <= self::TTL ) {
				return true;
			}
			$session->set( $key, null );
			return false;
		}
		self::stamp( $session, $key );
		return true;
	}
}
