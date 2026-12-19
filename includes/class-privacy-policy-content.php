<?php
/**
 * Texto sugerido para la guía de privacidad de WordPress (Ajustes > Privacidad).
 *
 * Refleja lo que el plugin envía de verdad a Trusteed (ver «External services» del
 * readme.txt). Sólo aplica con la tienda conectada: sin conexión no se envía nada.
 *
 * @package Trusteed
 */

// Prevent direct access.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class Trusteed_Privacy_Policy_Content
 */
class Trusteed_Privacy_Policy_Content {

	/**
	 * @return void
	 */
	public static function register(): void {
		add_action( 'admin_init', array( __CLASS__, 'add_policy_content' ) );
	}

	/**
	 * @return void
	 */
	public static function add_policy_content(): void {
		if ( function_exists( 'wp_add_privacy_policy_content' ) ) {
			wp_add_privacy_policy_content( 'Trusteed for WooCommerce', self::content() );
		}
	}

	/**
	 * @return string HTML sugerido.
	 */
	public static function content(): string {
		$terms   = esc_url( 'https://trusteed.xyz/en/terms' );
		$privacy = esc_url( 'https://trusteed.xyz/en/privacy' );

		$paragraphs = array(
			__( 'Suggested text. Once your store is connected to Trusteed, this store sends data to Trusteed (api.trusteed.xyz) so that your rules for AI agents can be checked and applied. Nothing is sent until the store is connected.', 'trusteed-for-woocommerce' ),
			__( 'At every checkout, including customers who are not using an AI agent, the store sends: the cart total and currency, the number of items, coupon codes, each line\'s product id, quantity and unit price, the product categories, the billing and shipping country, the payment method chosen, and a few yes/no signals about the cart and address (for example, whether a shipping address looks like a PO box). When an AI agent is involved, its identifier is sent too. The street address itself is not sent.', 'trusteed-for-woocommerce' ),
			__( 'For every order whose status becomes Completed, the store sends the order id and number, currency, total and dates. For orders placed by an AI agent, it also sends the agent identifier when the order is placed, refunded or cancelled.', 'trusteed-for-woocommerce' ),
			__( 'The store does not send customers\' names, email addresses, phone numbers or street addresses. Trusteed also receives the public product catalog, the store\'s tax display settings, the address and title of its published Terms, Privacy and Returns pages, and the plugin version.', 'trusteed-for-woocommerce' ),
			__( 'The store also sends Trusteed its store and installation identifiers, the plugin version, which of its agent-related settings are switched on, and the time of that report; the pages it publishes as Terms, Privacy and Returns are sent with their last-modified date. When an order placed through an AI agent is completed, the agent identifier and the other Trusteed references stored on the order are included, and when the checks for an agent\'s checkout could not finish, Trusteed is told that agent\'s identifier and a reason code. If a request to your store carries an AI agent\'s signature, the request method, address and signature headers (never cookies) are sent to check it, unless you set that check to Off. When an administrator opens the Trusteed panel, that administrator\'s numeric WordPress user ID is sent to obtain a short-lived session token.', 'trusteed-for-woocommerce' ),
			/* translators: 1: Terms of Service URL, 2: Privacy Policy URL. */
			sprintf( __( 'Trusteed Terms of Service: %1$s. Trusteed Privacy Policy: %2$s.', 'trusteed-for-woocommerce' ), $terms, $privacy ),
		);

		return wp_kses_post( '<p class="privacy-policy-tutorial">' . implode( '</p><p>', array_map( 'esc_html', $paragraphs ) ) . '</p>' );
	}
}
