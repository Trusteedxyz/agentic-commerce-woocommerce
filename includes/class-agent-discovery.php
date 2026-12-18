<?php
/**
 * Señal para agentes en la web de la tienda: dónde se compra como agente.
 *
 * Un agente con navegador puede comprar pulsando los botones de la web
 * (`?add-to-cart=`) en vez de las tools de checkout del MCP. Esa compra no
 * lleva identidad verificable ni TrustReceipt de agente, y el comercio puede
 * tratarla como humana. Esta clase publica, en la propia web, un `/llms.txt`
 * que lo dice y apunta al MCP de la tienda, y un `<link rel="alternate">`
 * en la cabecera que lo anuncia.
 *
 * Sólo texto visible y público: nada oculto al visitante dirigido a agentes
 * (sería el patrón de la inyección de instrucciones). No cambia ningún
 * veredicto ni ninguna clasificación. Si ya existe un `/llms.txt` (fichero
 * físico u otro plugin), no responde.
 *
 * @package Trusteed
 * @since 2.5.3
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Trusteed_Agent_Discovery {

	const LLMS_PATH        = '/llms.txt';
	const CHECKOUT_GUIDE   = 'https://trusteed.xyz/.well-known/agent-checkout-guide.lite.json';
	const OPTION_SLUG      = 'agenticmcp_store_slug';
	const OPTION_ENDPOINT  = 'agenticmcp_mcp_endpoint';

	public function init(): void {
		add_action( 'wp_head', array( $this, 'print_head_link' ), 5 );
		add_action( 'template_redirect', array( $this, 'maybe_serve_llms_txt' ), 1 );
	}

	/** Endpoint MCP de la tienda, o '' si el plugin no está conectado. */
	public function mcp_endpoint(): string {
		$slug     = (string) get_option( self::OPTION_SLUG, '' );
		$endpoint = (string) get_option( self::OPTION_ENDPOINT, '' );
		$default  = defined( 'TRUSTEED_API_BASE' ) ? (string) TRUSTEED_API_BASE : '';
		$base     = class_exists( 'Trusteed_Options' ) ? (string) Trusteed_Options::get_option( 'api_base_url', $default ) : $default;
		return self::resolve_endpoint( $slug, $endpoint, $base );
	}

	/**
	 * Endpoint MCP absoluto a partir de lo guardado (P8, informe A1 2026-11-23).
	 *
	 * Tras conectar, «MCP Endpoint» salía vacío y la base guardaba una ruta RELATIVA
	 * (`/slug/mcp/discovery`). Con la tienda conectada (slug guardado), un valor relativo, ausente o que no sea una URL
	 * absoluta se reconstruye contra la base de la API en vez de dejar la pantalla en blanco y el llms.txt sin publicar.
	 * Sin slug no se inventa nada: sigue siendo «no conectado».
	 *
	 * @param string $slug     Slug de la tienda guardado ('' = no conectada).
	 * @param string $endpoint Valor guardado (absoluto, ruta relativa, antiguo /mcp o vacío).
	 * @param string $api_base Base de la API (https://api.trusteed.xyz).
	 * @return string
	 */
	public static function resolve_endpoint( string $slug, string $endpoint, string $api_base ): string {
		if ( '' === $slug ) {
			return '';
		}
		$base     = rtrim( trim( $api_base ), '/' );
		$endpoint = trim( $endpoint );
		if ( preg_match( '#^https?://#i', $endpoint ) ) {
			return self::normalize_endpoint( $endpoint );
		}
		if ( '' !== $base && '' !== $endpoint && '/' === $endpoint[0] && 0 !== strpos( $endpoint, '//' ) ) {
			return self::normalize_endpoint( $base . $endpoint );
		}
		return '' === $base ? '' : $base . '/' . rawurlencode( $slug ) . '/mcp/discovery';
	}

	/** Un alta anterior a 2.5.5 guardó el /mcp unificado, retirado (410): se publica su sucesor, el bucket de descubrimiento. */
	public static function normalize_endpoint( string $endpoint ): string {
		return preg_match( '#/mcp/?$#', $endpoint ) ? rtrim( $endpoint, '/' ) . '/discovery' : $endpoint;
	}

	public function print_head_link(): void {
		if ( '' === $this->mcp_endpoint() ) {
			return;
		}
		printf(
			'<link rel="alternate" type="text/plain" title="llms.txt" href="%s" />' . "\n",
			esc_url( home_url( self::LLMS_PATH ) )
		);
	}

	public function maybe_serve_llms_txt(): void {
		$endpoint = $this->mcp_endpoint();
		if ( '' === $endpoint || ! is_404() ) {
			return;
		}
		$request_uri  = isset( $_SERVER['REQUEST_URI'] ) && is_string( $_SERVER['REQUEST_URI'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '';
		$request_path = (string) wp_parse_url( $request_uri, PHP_URL_PATH );
		$own_path     = (string) wp_parse_url( home_url( self::LLMS_PATH ), PHP_URL_PATH );
		if ( ! self::is_llms_request( $request_path, $own_path ) ) {
			return;
		}
		status_header( 200 );
		header( 'Content-Type: text/plain; charset=utf-8' );
		header( 'X-Robots-Tag: noindex' );
		echo self::build_llms_txt( (string) get_bloginfo( 'name' ), $endpoint ); // phpcs:ignore WordPress.Security.EscapeOutput
		exit;
	}

	/** Coincidencia exacta con la ruta propia (admite instalaciones en subdirectorio). */
	public static function is_llms_request( string $request_path, string $own_path ): bool {
		return '' !== $own_path && $request_path === $own_path;
	}

	/** Endpoint del bucket de checkout, hermano del de descubrimiento; '' si no se puede derivar. */
	public static function checkout_endpoint( string $mcp_endpoint ): string {
		return preg_match( '#/mcp/discovery/?$#', $mcp_endpoint ) ? (string) preg_replace( '#/mcp/discovery/?$#', '/mcp/checkout', $mcp_endpoint ) : '';
	}

	public static function build_llms_txt( string $site_name, string $mcp_endpoint ): string {
		$name     = '' !== trim( $site_name ) ? trim( $site_name ) : 'Store';
		$checkout = self::checkout_endpoint( $mcp_endpoint );
		$lines    = array(
			"# {$name}",
			'',
			'> Store connected to Trusteed. AI agents should buy through the MCP checkout tools, not by pressing the buttons of this website.',
			'',
			'## Buy as an agent',
			'',
			"- Discovery MCP endpoint: {$mcp_endpoint}",
		);
		if ( '' !== $checkout ) {
			$lines[] = "- Checkout MCP endpoint: {$checkout}";
		}
		$lines[] = '- Steps: on the discovery endpoint, create_agent_credential (where the store accepts guest agent purchases) and search_products. On the checkout endpoint: create_cart, get_shipping_rates with the buyer\'s delivery address, select_shipping_option, then preview_checkout. Where guest purchases are not accepted, checkout needs an OAuth 2.1 client-credentials token registered in advance for the agent operator.';
		$lines[] = '- Before the first write, get_checkout_conditions (served on both endpoints) says what this store asks of a checkout made through these tools. Limits are in minor units of the store currency.';
		$lines[] = '- preview_checkout returns the order total and says whether it is final (total_is_final, tax_status). Do not tell the buyer a total is final when total_is_final is false.';
		$lines[] = '- With a guest credential, preview_checkout may need the buyer\'s spending limit (payment mandate); without it the answer is guest_mandate_required. The mandate limits what the agent may spend; it does not show that the buyer agreed.';
		$lines[] = '- If preview_checkout returns payment_options, ask the buyer which one to use. Never ask for card numbers or wallet keys.';
		$lines[] = '- If preview_checkout returns approval_url, give that link to the buyer. On that page the buyer sees the items, the total and the payment option, and approves. Then call await_checkout_approval if it is in the tool list, and complete_checkout once the approval is reported. If the store needs a further confirmation, complete_checkout says so in next_action: follow it.';
		$lines[] = '- A preview is a quote, not an order: the order is placed at complete_checkout.';
		$lines[] = '- Checkout guide: ' . self::CHECKOUT_GUIDE;
		return implode(
			"\n",
			array_merge(
				$lines,
				array(
					'',
					'## Buying through the website',
					'',
					'A purchase made by driving this website (its add-to-cart buttons or checkout form) bypasses the agent flow: it carries no agent TrustReceipt and, unless the agent signs its requests, no verifiable agent identity; the merchant may treat it as a human purchase.',
					'',
				)
			)
		);
	}
}
