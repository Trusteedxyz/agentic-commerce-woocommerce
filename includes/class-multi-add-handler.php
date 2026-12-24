<?php
/**
 * Multi-add handler — consumes `?agenticmcp_multi_add=1&items[N][...]` URLs
 * emitted by Trusteed_Cart_Bridge::build_checkout_url() for multi-item
 * agent carts, populates WC()->cart, then redirects to the checkout page
 * preserving the agent identity params for the enforcer.
 *
 * WooCommerce native `?add-to-cart=<id>` handles a single product only.
 * Without this handler multi-item agent carts arrived empty (or with the
 * first item only), silently degrading the agentic checkout flow.
 *
 * Trust model:
 *  - URL is emitted by Trusteed_Cart_Bridge after server-side validation
 *    (auth, in_stock, purchasable, max-50 items).
 *  - We re-validate each product server-side here (in case the URL is
 *    reused/shared) and hard-cap items at MAX_LINE_ITEMS=50 as defense
 *    in depth.
 *  - NO nonce check: the URL is meant to be opened by the buyer in a
 *    fresh browser session; nonces would not be available.
 *
 * @package Trusteed
 * @since   1.6.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class Trusteed_Multi_Add_Handler
 *
 * @since 1.6.0
 */
class Trusteed_Multi_Add_Handler {

	/**
	 * Query flag that activates this handler.
	 *
	 * @var string
	 */
	const FLAG_PARAM = 'agenticmcp_multi_add';

	/**
	 * Hard cap mirroring Trusteed_Cart_Bridge::MAX_LINE_ITEMS.
	 *
	 * @var int
	 */
	const MAX_LINE_ITEMS = 50;

	/**
	 * Maximum quantity accepted for one line of a multi-add link.
	 *
	 * @var int
	 */
	const MAX_QUANTITY = 999;

	/**
	 * Register the wp_loaded hook (runs after WC has booted its session
	 * + cart, before template_redirect — early enough to add to cart and
	 * still safely redirect via wp_safe_redirect()).
	 *
	 * @return void
	 */
	public function init(): void {
		add_action( 'wp_loaded', array( $this, 'maybe_handle' ), 20 );
	}

	/**
	 * Inspect the current request and, if it matches the multi-add shape,
	 * populate the cart and redirect to checkout.
	 *
	 * @return void
	 */
	public function maybe_handle(): void {
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- public, shareable purchase link built by the MCP/agent: it cannot carry a nonce. It only adds purchasable products to the visitor's own cart (quantities and ids are strictly validated below) and redirects to checkout, where WooCommerce validates its own nonce.
		$flag = isset( $_GET[ self::FLAG_PARAM ] ) && is_string( $_GET[ self::FLAG_PARAM ] ) ? sanitize_key( wp_unslash( $_GET[ self::FLAG_PARAM ] ) ) : '';
		if ( '1' !== $flag ) {
			return;
		}
		$raw_items = isset( $_GET['items'] ) ? map_deep( wp_unslash( $_GET['items'] ), 'sanitize_text_field' ) : null;
		// phpcs:enable WordPress.Security.NonceVerification.Recommended
		if ( ! is_array( $raw_items ) ) {
			return;
		}
		if ( ! function_exists( 'WC' ) || ! WC()->cart ) {
			return;
		}

		if ( count( $raw_items ) > self::MAX_LINE_ITEMS ) {
			wp_die(
				esc_html(
					sprintf(
						/* translators: %d: maximum allowed line items */
						__( 'AgenticMCP multi-add: too many line items (max %d).', 'trusteed-for-woocommerce' ),
						self::MAX_LINE_ITEMS
					)
				),
				'',
				array( 'response' => 400 )
			);
		}

		$added_any = false;

		foreach ( self::parse_items( $raw_items ) as $item ) {
			$product_id   = $item['product_id'];
			$quantity     = $item['quantity'];
			$variation_id = $item['variation_id'];

			$target_id = $variation_id > 0 ? $variation_id : $product_id;
			$product   = function_exists( 'wc_get_product' ) ? wc_get_product( $target_id ) : null;

			if ( ! $product instanceof \WC_Product ) {
				continue;
			}
			if ( ! $product->is_purchasable() || ! $product->is_in_stock() ) {
				continue;
			}

			$result = WC()->cart->add_to_cart( $product_id, $quantity, $variation_id );
			if ( false !== $result ) {
				$added_any = true;
			}
		}

		if ( ! $added_any ) {
			return;
		}

		$forwarded = self::forwarded_query_args( self::read_forwardable_params() );

		$checkout_url = function_exists( 'wc_get_checkout_url' ) ? wc_get_checkout_url() : home_url( '/checkout/' );
		$redirect_to  = empty( $forwarded ) ? $checkout_url : add_query_arg( $forwarded, $checkout_url );

		wp_safe_redirect( $redirect_to );
		exit;
	}

	/**
	 * Strict validation of the `items` structure: a list of arrays whose
	 * `product_id` / `quantity` / `variation_id` are plain decimal integers
	 * (max 10 / 4 / 10 digits, quantity 1..MAX_QUANTITY). Anything else —
	 * non-arrays, extra keys, non-numeric, zero, over-limit — is dropped, never
	 * a fatal. Pure.
	 *
	 * @since 2.5.14
	 *
	 * @param array $raw_items Already unslashed + sanitized `items`.
	 * @return array<int,array{product_id:int,quantity:int,variation_id:int}>
	 */
	public static function parse_items( array $raw_items ): array {
		$items = array();
		foreach ( array_slice( $raw_items, 0, self::MAX_LINE_ITEMS ) as $item ) {
			if ( ! is_array( $item ) ) {
				continue;
			}
			$product_id   = self::decimal( $item['product_id'] ?? null, 10 );
			$quantity     = self::decimal( $item['quantity'] ?? null, 4 );
			$variation_id = self::decimal( $item['variation_id'] ?? null, 10 );

			if ( $product_id < 1 || $quantity < 1 || $quantity > self::MAX_QUANTITY ) {
				continue;
			}
			$items[] = array(
				'product_id'   => $product_id,
				'quantity'     => $quantity,
				'variation_id' => $variation_id,
			);
		}
		return $items;
	}

	/**
	 * A decimal-digits string of at most $max_digits characters as int; 0 otherwise.
	 *
	 * @param mixed $value      Untrusted value.
	 * @param int   $max_digits Maximum length.
	 * @return int
	 */
	private static function decimal( $value, int $max_digits ): int {
		if ( ! is_string( $value ) && ! is_int( $value ) ) {
			return 0;
		}
		$value = (string) $value;
		return 1 === preg_match( '/^\d{1,' . $max_digits . '}$/', $value ) ? absint( $value ) : 0;
	}

	/**
	 * Reads, one by one and sanitized, the only three query params that can survive the redirect: the agent
	 * identity (DID + token) and the origin marker (only its presence counts). Nothing else of the request is read.
	 *
	 * @since 2.5.24
	 *
	 * @return array<string,string>
	 */
	public static function read_forwardable_params(): array {
		$query = array();
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- public add-to-cart link, same as the handler above; each value is unslashed and sanitized.
		// Decode BEFORE sanitizing: sanitize_text_field strips %xx octets, which would corrupt a DID encoded twice (did%3Aweb...).
		if ( isset( $_GET[ Trusteed_Cart_Bridge::AGENT_ID_PARAM ] ) && is_string( $_GET[ Trusteed_Cart_Bridge::AGENT_ID_PARAM ] ) ) {
			$query[ Trusteed_Cart_Bridge::AGENT_ID_PARAM ] = sanitize_text_field( rawurldecode( wp_strip_all_tags( wp_unslash( $_GET[ Trusteed_Cart_Bridge::AGENT_ID_PARAM ] ) ) ) );
		}
		if ( isset( $_GET[ Trusteed_Cart_Bridge::AGENT_TOKEN_PARAM ] ) && is_string( $_GET[ Trusteed_Cart_Bridge::AGENT_TOKEN_PARAM ] ) ) {
			$query[ Trusteed_Cart_Bridge::AGENT_TOKEN_PARAM ] = sanitize_text_field( rawurldecode( wp_strip_all_tags( wp_unslash( $_GET[ Trusteed_Cart_Bridge::AGENT_TOKEN_PARAM ] ) ) ) );
		}
		if ( isset( $_GET[ Trusteed_Cart_Bridge::ORIGIN_PARAM ] ) ) {
			$query[ Trusteed_Cart_Bridge::ORIGIN_PARAM ] = '1';
		}
		// phpcs:enable WordPress.Security.NonceVerification.Recommended
		return $query;
	}

	/**
	 * Query params that survive the redirect to checkout: the agent identity
	 * (DID + token) and, since 2.3.6, the origin marker of our MCP — without it
	 * a multi-line agent cart would reach the checkout looking human. The
	 * `items[N]` / `agenticmcp_multi_add` payload is dropped to keep the URL
	 * tidy. Pure: reads only the array it receives.
	 *
	 * @since 2.3.6
	 *
	 * @param array $query Request query ($_GET).
	 * @return array
	 */
	public static function forwarded_query_args( array $query ): array {
		$forwarded = array();
		foreach ( array( Trusteed_Cart_Bridge::AGENT_ID_PARAM, Trusteed_Cart_Bridge::AGENT_TOKEN_PARAM ) as $param ) {
			if ( isset( $query[ $param ] ) && is_string( $query[ $param ] ) ) {
				$forwarded[ $param ] = rawurlencode(
					sanitize_text_field( rawurldecode( wp_unslash( $query[ $param ] ) ) )
				);
			}
		}
		if ( isset( $query[ Trusteed_Cart_Bridge::ORIGIN_PARAM ] ) ) {
			$forwarded[ Trusteed_Cart_Bridge::ORIGIN_PARAM ] = 'mcp';
		}
		return $forwarded;
	}
}
