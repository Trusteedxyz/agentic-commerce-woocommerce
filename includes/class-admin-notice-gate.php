<?php
/**
 * Dónde se muestran los avisos del plugin y cuándo vuelve uno descartado.
 *
 * @package Trusteed
 */

// Prevent direct access.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Los avisos solo salen en las pantallas de Trusteed, de WooCommerce y de Plugins. Un aviso descartable que el
 * usuario cierra no vuelve mientras el problema sea el mismo: se guarda, por usuario, la huella del problema y se
 * olvida cuando el problema desaparece o cambia.
 */
class Trusteed_Admin_Notice_Gate {

	const AJAX_ACTION = 'trusteed_dismiss_notice';
	const NONCE       = 'trusteed_dismiss_notice';
	const USER_META   = 'trusteed_dismissed_notices';

	/** Pantallas permitidas: Plugins, las de Trusteed y las de WooCommerce (ajustes, pedidos y productos incluidos). */
	const SCREEN_PATTERN = '/^plugins$|trusteed|woocommerce|(^|_)wc-|shop_order|^product$|^edit-product/i';

	public static function register(): void {
		add_action( 'wp_ajax_' . self::AJAX_ACTION, array( __CLASS__, 'ajax_dismiss' ) );
	}

	public static function screen_allowed(): bool {
		if ( ! function_exists( 'get_current_screen' ) ) {
			return false;
		}
		$screen = get_current_screen();
		return is_object( $screen ) && isset( $screen->id ) && 1 === preg_match( self::SCREEN_PATTERN, (string) $screen->id );
	}

	/** En las pantallas de Trusteed el aviso no se puede descartar: el problema se arregla ahí mismo. */
	public static function on_trusteed_screen(): bool {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		return is_object( $screen ) && isset( $screen->id ) && false !== stripos( (string) $screen->id, 'trusteed' );
	}

	/**
	 * ¿Se muestra el aviso? Falso fuera de las pantallas permitidas y si el usuario lo descartó con esta misma huella.
	 *
	 * @param mixed $problem        Lo que identifica el problema (su valor actual); si cambia, el aviso vuelve.
	 * @param bool  $not_dismissible_on_trusteed Si es true, en las pantallas de Trusteed se ignora el descarte hecho en
	 *                                           otra pantalla (allí el aviso no se puede cerrar).
	 */
	public static function should_show( string $id, $problem, bool $not_dismissible_on_trusteed = false ): bool {
		if ( ! self::screen_allowed() ) {
			return false;
		}
		if ( $not_dismissible_on_trusteed && self::on_trusteed_screen() ) {
			return true;
		}
		return ( self::dismissed()[ $id ] ?? '' ) !== self::fingerprint( $problem );
	}

	/** El problema ya no existe: se olvida el descarte para que, si vuelve, se muestre. */
	public static function forget( string $id ): void {
		$all = self::dismissed();
		if ( isset( $all[ $id ] ) && function_exists( 'get_current_user_id' ) ) {
			unset( $all[ $id ] );
			update_user_meta( get_current_user_id(), self::USER_META, $all );
		}
	}

	/** Imprime los atributos que hacen que la «x» del aviso lo descarte de verdad (ya escapados). */
	public static function print_attributes( string $id, $problem ): void {
		printf(
			' data-trusteed-notice="%s" data-trusteed-fp="%s"',
			esc_attr( $id ),
			esc_attr( self::fingerprint( $problem ) )
		);
	}

	public static function print_script(): void {
		if ( ! self::screen_allowed() ) {
			return;
		}
		$nonce = wp_create_nonce( self::NONCE );
		$js    = 'document.addEventListener("click",function(e){var b=e.target.closest(".notice[data-trusteed-notice] .notice-dismiss");if(!b){return;}'
			. 'var n=b.closest(".notice");var d=new URLSearchParams({action:"' . self::AJAX_ACTION . '",_ajax_nonce:"' . esc_js( $nonce ) . '",notice:n.getAttribute("data-trusteed-notice"),fp:n.getAttribute("data-trusteed-fp")});'
			. 'fetch(ajaxurl,{method:"POST",credentials:"same-origin",body:d});});';
		wp_add_inline_script( 'common', $js );
	}

	public static function ajax_dismiss(): void {
		check_ajax_referer( self::NONCE );
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_send_json_error( null, 403 );
		}
		$id = isset( $_POST['notice'] ) && is_string( $_POST['notice'] ) ? sanitize_key( wp_unslash( $_POST['notice'] ) ) : '';
		$fp = isset( $_POST['fp'] ) && is_string( $_POST['fp'] ) ? sanitize_key( wp_unslash( $_POST['fp'] ) ) : '';
		if ( '' === $id || '' === $fp ) {
			wp_send_json_error( null, 400 );
		}
		self::remember( $id, $fp );
		wp_send_json_success();
	}

	/** Guarda, para el usuario actual, que descartó el aviso `$id` con la huella `$fp`. */
	public static function remember( string $id, string $fp ): void {
		$all        = self::dismissed();
		$all[ $id ] = $fp;
		update_user_meta( get_current_user_id(), self::USER_META, $all );
	}

	/** @return array<string,string> */
	private static function dismissed(): array {
		if ( ! function_exists( 'get_current_user_id' ) ) {
			return array();
		}
		$all = get_user_meta( get_current_user_id(), self::USER_META, true );
		return is_array( $all ) ? $all : array();
	}

	/** @param mixed $problem */
	private static function fingerprint( $problem ): string {
		return substr( md5( (string) wp_json_encode( $problem ) ), 0, 16 );
	}
}
