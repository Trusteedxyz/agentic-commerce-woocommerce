<?php
/**
 * C14 — latido horario hacia `POST /api/v1/plugin/heartbeat`.
 *
 * El plugin sólo empujaba catálogo por eventos de producto: una tienda estable
 * pasaba días sin tocar la API y C14 no sabía si el plugin seguía vivo. El
 * latido deja una fila `sync_logs` success por hora, sin tocar el catálogo.
 * Mismo credencial (`X-AgenticMCP-Key`) que el sync. Fallos: log, nunca fatal.
 *
 * 2.5.19: el latido no confirma el catálogo por sí mismo. Si el último sync
 * completo correcto es viejo, encola uno y es ese sync el que refresca la fecha.
 *
 * @package Trusteed
 * @since   2.4.2 (taxConfig: 2.4.3, policyPages: 2.4.8, returns/source: 2.5.11)
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Trusteed_Heartbeat {

	public const HOOK     = 'trusteed_heartbeat_hourly';
	public const ENDPOINT = '/api/v1/plugin/heartbeat';

	/** Sync completo en segundo plano (`Trusteed_Catalog_Sync::sync_full_catalog_step`, una página por ejecución). */
	public const FULL_SYNC_HOOK = 'trusteed_full_catalog_sync';

	/**
	 * Edad del último sync correcto a partir de la cual se repite. 4,5 h y no 5:
	 * con un latido horario, 5 h dispararía a las 6 h, ya en `stale`.
	 */
	public const FULL_SYNC_MAX_AGE = 16200;

	/** Opción con el ID de la página de devoluciones/desistimiento que elige el comercio. */
	public const RETURNS_OPTION = 'trusteed_returns_page_id';

	/** Página nativa «Reembolsos y devoluciones» de WooCommerce (Ajustes > Avanzado). */
	public const WC_REFUND_RETURNS_OPTION = 'woocommerce_refund_returns_page_id';

	public static function register(): void {
		add_action( self::HOOK, array( self::class, 'send' ) );
		add_action( 'init', array( self::class, 'ensure_scheduled' ), 20 );
	}

	/** Programa el evento horario si falta (activación, y red de seguridad en init). */
	public static function ensure_scheduled(): void {
		if ( ! wp_next_scheduled( self::HOOK ) ) {
			wp_schedule_event( time() + 60, 'hourly', self::HOOK );
		}
	}

	public static function unschedule(): void {
		wp_clear_scheduled_hook( self::HOOK );
		wp_clear_scheduled_hook( self::FULL_SYNC_HOOK );
		if ( function_exists( 'as_unschedule_all_actions' ) ) {
			as_unschedule_all_actions( self::FULL_SYNC_HOOK, array(), 'trusteed' );
		}
	}

	/**
	 * Ajustes fiscales de WooCommerce. La API los usa para saber si el precio
	 * sincronizado (`get_price()`, tal como se introdujo) y el que ve un agente
	 * (visualización de la tienda) están en la misma base fiscal.
	 *
	 * @return array{calcTaxes:bool,pricesIncludeTax:bool,taxDisplayShop:string}
	 */
	public static function tax_config(): array {
		return array(
			'calcTaxes'        => 'yes' === get_option( 'woocommerce_calc_taxes', 'no' ),
			'pricesIncludeTax' => 'yes' === get_option( 'woocommerce_prices_include_tax', 'no' ),
			'taxDisplayShop'   => 'incl' === get_option( 'woocommerce_tax_display_shop', 'excl' ) ? 'incl' : 'excl',
		);
	}

	/**
	 * Páginas de términos y de privacidad de la tienda (D6, 2026-10-15). Sólo la
	 * URL, el título y la fecha de modificación de las que están PUBLICADAS: ni
	 * borradores, ni privadas, ni el cuerpo. La API las guarda como importadas,
	 * aparte de lo que declara el comercio, y no cuentan para el trust score.
	 *
	 * @return array<int,array{type:string,url:string,title:string,page_modified_at:string,source:string}>
	 */
	public static function policy_pages(): array {
		$sources = array(
			'terms'   => 'woocommerce_terms_page_id',
			'privacy' => 'wp_page_for_privacy_policy',
			// La que el comercio elige en Ajustes de Trusteed; si no está publicada, la nativa
			// de WooCommerce (Ajustes > Avanzado), también una elección suya. Nunca
			// se adivina por el título.
			'returns' => self::RETURNS_OPTION,
		);
		$pages   = array();
		foreach ( $sources as $type => $option ) {
			$id = (int) get_option( $option, 0 );
			if ( 'returns' === $type && ( $id <= 0 || 'publish' !== get_post_status( $id ) ) ) {
				$id = (int) get_option( self::WC_REFUND_RETURNS_OPTION, 0 );
			}
			if ( $id <= 0 || 'publish' !== get_post_status( $id ) ) {
				continue;
			}
			$url      = get_permalink( $id );
			$modified = (string) get_post_field( 'post_modified_gmt', $id );
			$ts       = strtotime( $modified . ' UTC' );
			if ( ! is_string( $url ) || '' === $url || false === $ts ) {
				continue;
			}
			$pages[] = array(
				'type'             => $type,
				'url'              => $url,
				'title'            => (string) get_the_title( $id ),
				'page_modified_at' => gmdate( 'Y-m-d\TH:i:s\Z', $ts ),
				'source'           => 'woocommerce_page',
			);
		}
		return $pages;
	}

	/**
	 * Cuerpo del latido.
	 *
	 * @return array{taxConfig:array,policyPages:array}
	 */
	public static function build_payload(): array {
		return array(
			'taxConfig'   => self::tax_config(),
			'policyPages' => self::policy_pages(),
		);
	}

	/**
	 * Encola un sync completo si el último correcto es viejo o no existe.
	 * Deduplicado: Action Scheduler si está, evento único de wp-cron si no.
	 */
	public static function maybe_enqueue_full_sync(): void {
		$last = strtotime( (string) get_option( 'agenticmcp_last_sync_success', '' ) );
		if ( false !== $last && time() - $last < self::FULL_SYNC_MAX_AGE ) {
			return;
		}
		// Un sync que falla o muere por tiempo no avanza la fecha: sin esta pausa se repetiría en cada latido.
		if ( get_transient( 'agenticmcp_full_sync_pause' ) ) {
			return;
		}
		set_transient( 'agenticmcp_full_sync_pause', 1, self::FULL_SYNC_MAX_AGE );
		if ( function_exists( 'as_enqueue_async_action' ) ) {
			if ( function_exists( 'as_has_scheduled_action' ) && as_has_scheduled_action( self::FULL_SYNC_HOOK, array(), 'trusteed' ) ) {
				return;
			}
			as_enqueue_async_action( self::FULL_SYNC_HOOK, array(), 'trusteed' );
			return;
		}
		if ( ! wp_next_scheduled( self::FULL_SYNC_HOOK ) ) {
			wp_schedule_single_event( time() + 5, self::FULL_SYNC_HOOK );
		}
	}

	/**
	 * Envía el latido. Devuelve true si la API respondió 2xx.
	 */
	public static function send(): bool {
		try {
			if ( '' === Trusteed_Api_Client::get_stored_api_key() ) {
				return false; // Tienda no conectada: nada que latir.
			}
			$response = ( new Trusteed_Api_Client() )->post( self::ENDPOINT, self::build_payload() );
			if ( is_wp_error( $response ) ) {
				Trusteed_Logger::error( '[trusteed.heartbeat] failed: ' . $response->get_error_message() );
				return false;
			}
			// Un 4xx sin mensaje llega como array, no como WP_Error.
			$status = (int) ( $response['status'] ?? 0 );
			if ( $status < 200 || $status >= 300 ) {
				Trusteed_Logger::error( '[trusteed.heartbeat] failed: HTTP ' . $status );
				return false;
			}
			self::maybe_enqueue_full_sync();
			return true;
		} catch ( \Throwable $e ) {
			Trusteed_Logger::error( '[trusteed.heartbeat] exception: ' . get_class( $e ) );
			return false;
		}
	}
}
