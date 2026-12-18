<?php
/**
 * Firma RFC 9421 / Web Bot Auth de un agente que compra NAVEGANDO la web.
 *
 * Un agente de navegador (browser-use) entra al checkout como un humano: no hay
 * DID ni marca del puente de carrito. Si la petición trae `Signature-Input` /
 * `Signature`, se reenvía a la API de Trusteed (verify-agent-signature, auth S2S
 * por tienda) y el modo `browser_agent_signature_mode` decide qué se hace:
 *
 *  - off      no hace nada (ni una llamada).
 *  - observe  verifica y anota el resultado; NO cambia la clasificación (defecto).
 *  - enforce  `verified` ⇒ agente con la clave como identidad; `spoofed` ⇒ agente
 *             sin identidad; cualquier otro estado, error o timeout ⇒ humano.
 *
 * Fail-open en la clasificación: una avería de la verificación nunca bloquea ni
 * reclasifica, porque eso castigaría a una persona por un fallo nuestro.
 *
 * @package Trusteed
 * @since 2.5.2
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Trusteed_Browser_Agent_Signature {

	const MODES        = array( 'off', 'observe', 'enforce' );
	const DEFAULT_MODE = 'observe';

	/** Meta del pedido: JSON {status, provider, keyId}. */
	const META_KEY = '_trusteed_browser_agent_signature';

	/**
	 * Atribución arrastrada por la SESIÓN DEL SERVIDOR de WooCommerce (2.5.15). El agente que firma
	 * la navegación pero no el envío final no pierde la atribución. Solo se guarda un `verified`
	 * devuelto por nuestra API; el cliente solo recibe el id opaco de sesión de WooCommerce.
	 */
	const SESSION_KEY         = 'trusteed_bas_verified';
	const SESSION_BUDGET_KEY  = 'trusteed_bas_budget';
	const SESSION_TTL_SECONDS = 1800; // 30 min desde la verificación.
	/** Máximo de llamadas a la API desde peticiones de navegación por sesión y ventana. */
	const VERIFY_LIMIT          = 10;
	const VERIFY_WINDOW_SECONDS = 600;

	const SOURCE_ORDER_REQUEST = 'order_request';
	const SOURCE_SESSION       = 'earlier_request_in_session';

	const TIMEOUT_SECONDS = 1.5;
	const ENDPOINT        = '/v1/embed/agentic-tools/verify-agent-signature';
	const KNOWN_STATUSES  = array( 'verified', 'spoofed', 'unverified', 'skipped' );

	/** Nunca se reenvían, aunque `Signature-Input` los cubra (credenciales del navegador). */
	const NEVER_FORWARD = array( 'cookie', 'authorization', 'proxy-authorization', 'x-wp-nonce', 'x-trusteed-nonce' );

	private string $api_base;
	private string $merchant_id;
	/** @var string|callable():string Secreto S2S, o una función que lo descifra bajo demanda. */
	private $embed_secret;
	private string $mode;
	private string $site_origin;
	/** @var callable|null Reloj inyectable (tests); null = time(). */
	private $clock;

	/** @var array{key:string, result:?array}|null Una verificación por petición. */
	private ?array $cache = null;

	/**
	 * @param string|callable $embed_secret Secreto S2S o función que lo descifra (solo se invoca si hay que llamar).
	 * @param string          $site_url     home_url(): de ahí salen esquema y host. Nunca de Host (replay cross-host).
	 */
	public function __construct( string $api_base, string $merchant_id, $embed_secret, string $mode, string $site_url, ?callable $clock = null ) {
		$this->clock        = $clock;
		$this->api_base     = rtrim( $api_base, '/' );
		$this->merchant_id  = $merchant_id;
		$this->embed_secret = $embed_secret;
		$this->mode         = self::normalize_mode( $mode );
		$parts              = wp_parse_url( $site_url );
		$this->site_origin  = ( is_array( $parts ) && ! empty( $parts['scheme'] ) && ! empty( $parts['host'] ) )
			? strtolower( $parts['scheme'] ) . '://' . strtolower( $parts['host'] ) . ( isset( $parts['port'] ) ? ':' . $parts['port'] : '' )
			: '';
	}

	public function mode(): string {
		return $this->mode;
	}

	/** Ausente o desconocido ⇒ `observe` (el defecto: nunca cambia la clasificación). */
	public static function normalize_mode( ?string $raw ): string {
		$mode = strtolower( trim( (string) $raw ) );
		return in_array( $mode, self::MODES, true ) ? $mode : self::DEFAULT_MODE;
	}

	/**
	 * Solo llama con las tres cabeceras (Signature, Signature-Input, Signature-Agent) y una
	 * etiqueta común: sin eso la API no puede verificar nada y cada llamada gastaría cupo
	 * de la tienda (DoS del cupo S2S). `verified` solo se concede si la firma cubre
	 * `@authority` o `@target-uri` (si no, un replay contra otro host valdría) y hay un
	 * origen https en `Signature-Agent` al que atar la identidad.
	 *
	 * @param array $server `$_SERVER`.
	 * @return array{status:string, provider:string, keyId:string, agentId:string}|null null = nada que hacer.
	 */
	public function resolve( array $server ): ?array {
		if ( 'off' === $this->mode || '' === $this->merchant_id || '' === $this->site_origin ) {
			return null;
		}
		$input = (string) ( $server['HTTP_SIGNATURE_INPUT'] ?? '' );
		$sig   = (string) ( $server['HTTP_SIGNATURE'] ?? '' );
		$agent = (string) ( $server['HTTP_SIGNATURE_AGENT'] ?? '' );
		if ( '' === $input || '' === $sig || '' === $agent ) {
			return null;
		}
		$components = self::covered_components( $input );
		$labels     = array_intersect( array_keys( $components ), self::signature_labels( $sig ) );
		$uri        = (string) ( $server['REQUEST_URI'] ?? '' );
		if ( array() === $labels || '' === $uri ) {
			return null;
		}

		$key = sha1( $input . "\n" . $sig . "\n" . $agent );
		if ( null !== $this->cache && $this->cache['key'] === $key ) {
			return $this->cache['result'];
		}

		$secret = is_callable( $this->embed_secret ) ? (string) ( $this->embed_secret )() : (string) $this->embed_secret;
		if ( '' === $secret ) {
			return null;
		}
		$target = wp_parse_url( $uri );
		$path   = is_array( $target ) && isset( $target['path'] ) && '' !== $target['path'] ? $target['path'] : '/';
		$url    = $this->site_origin . $path . ( isset( $target['query'] ) ? '?' . $target['query'] : '' );

		$result = $this->call_api(
			$secret,
			array(
				'merchant_id' => $this->merchant_id,
				'method'      => strtoupper( (string) ( $server['REQUEST_METHOD'] ?? 'POST' ) ),
				'url'         => $url,
				'headers'     => $this->collect_headers( $server, $input ),
			)
		);
		$result = $this->bind_identity( $result, $components, $labels, $agent );
		Trusteed_Logger::debug(
			sprintf( '[amcp.browser_agent_signature] mode=%s status=%s provider=%s', $this->mode, $result['status'], $result['provider'] )
		);
		$this->cache = array( 'key' => $key, 'result' => $result );
		return $result;
	}

	/**
	 * Petición de navegación de la tienda: si trae las tres cabeceras de firma, verifica (con
	 * límite por sesión) y recuerda el resultado en la sesión del servidor. Sin cabeceras: no
	 * hace nada ni toca la sesión.
	 *
	 * @param array $server `$_SERVER`.
	 */
	public function capture( array $server ): void {
		if ( 'off' === $this->mode || ! self::has_signature_headers( $server ) ) {
			return;
		}
		$session = self::session();
		// Sin sesión previa no se verifica: WC_Session_Handler no persistiría el contador y cualquiera
		// que invente las tres cabeceras forzaría llamadas ilimitadas a la API. Un agente legítimo
		// ya tiene sesión al llegar al carrito/checkout. (El pedido firmado se verifica igualmente.)
		if ( null === $session || ! method_exists( $session, 'has_session' ) || ! $session->has_session() || ! $this->within_budget( $session ) ) {
			return;
		}
		$result = $this->resolve( $server );
		if ( null === $result ) {
			return;
		}
		$this->consume_budget( $session );
		$this->remember( $result );
	}

	/**
	 * `verified` ⇒ sustituye lo guardado (aunque sea otro agente); `spoofed` ⇒ borra (intento de
	 * suplantación en la sesión); `unverified`/`skipped`/`error` ⇒ ni guarda ni borra (fallo transitorio).
	 */
	public function remember( ?array $result ): void {
		if ( null === $result || 'off' === $this->mode ) {
			return;
		}
		if ( 'spoofed' === $result['status'] ) {
			$this->forget();
			return;
		}
		if ( 'verified' !== $result['status'] || '' === ( $result['agentId'] ?? '' ) ) {
			return;
		}
		$session = self::session();
		if ( null === $session ) {
			return;
		}
		// Un invitado sin cookie de sesión de WooCommerce no persiste nada: se la pedimos (id opaco).
		if ( method_exists( $session, 'set_customer_session_cookie' ) && method_exists( $session, 'has_session' ) && ! $session->has_session() ) {
			$session->set_customer_session_cookie( true );
		}
		$customer = self::customer_id( $session );
		if ( '' === $customer ) {
			return;
		}
		$session->set(
			self::SESSION_KEY,
			array(
				'status'      => 'verified',
				'provider'    => (string) $result['provider'],
				'keyId'       => (string) $result['keyId'],
				'agentId'     => (string) $result['agentId'],
				'verified_at' => $this->now(),
				'customer'    => $customer,
			)
		);
		$session->save_data();
	}

	/** Borra la atribución guardada (suplantación, caducidad o carrito vaciado/pedido hecho). */
	public function forget(): void {
		$session = self::session();
		if ( null !== $session && null !== $session->get( self::SESSION_KEY ) ) {
			$session->set( self::SESSION_KEY, null );
			$session->save_data();
		}
	}

	/**
	 * Atribución guardada y vigente de ESTA sesión, o null. Caducada ⇒ se borra; de otra sesión ⇒ se ignora.
	 *
	 * @return array{status:string, provider:string, keyId:string, agentId:string, verifiedAt:string}|null
	 */
	public function session_attribution(): ?array {
		$session = self::session();
		if ( 'off' === $this->mode || null === $session ) {
			return null;
		}
		$stored = $session->get( self::SESSION_KEY );
		if ( ! is_array( $stored ) || 'verified' !== ( $stored['status'] ?? null ) || ! is_int( $stored['verified_at'] ?? null ) ) {
			return null;
		}
		if ( $this->now() - $stored['verified_at'] > self::SESSION_TTL_SECONDS ) {
			$this->forget();
			return null;
		}
		$customer = self::customer_id( $session );
		if ( '' === $customer || ! hash_equals( (string) ( $stored['customer'] ?? '' ), $customer ) ) {
			return null;
		}
		return array(
			'status'     => 'verified',
			'provider'   => (string) ( $stored['provider'] ?? '' ),
			'keyId'      => (string) ( $stored['keyId'] ?? '' ),
			'agentId'    => (string) ( $stored['agentId'] ?? '' ),
			'verifiedAt' => gmdate( 'Y-m-d\TH:i:s\Z', $stored['verified_at'] ),
		);
	}

	private function now(): int {
		return null !== $this->clock ? (int) ( $this->clock )() : time();
	}

	/** @return object|null `WC()->session` (almacén del servidor), nunca una cookie ni un campo del cliente. */
	private static function session(): ?object {
		if ( ! function_exists( 'WC' ) ) {
			return null;
		}
		$wc = WC();
		return is_object( $wc ) && isset( $wc->session ) && is_object( $wc->session ) ? $wc->session : null;
	}

	private static function customer_id( object $session ): string {
		return method_exists( $session, 'get_customer_id' ) ? (string) $session->get_customer_id() : '';
	}

	private static function has_signature_headers( array $server ): bool {
		return '' !== (string) ( $server['HTTP_SIGNATURE_INPUT'] ?? '' )
			&& '' !== (string) ( $server['HTTP_SIGNATURE'] ?? '' )
			&& '' !== (string) ( $server['HTTP_SIGNATURE_AGENT'] ?? '' );
	}

	private function within_budget( object $session ): bool {
		$b = $session->get( self::SESSION_BUDGET_KEY );
		if ( ! is_array( $b ) || $this->now() - (int) ( $b['start'] ?? 0 ) >= self::VERIFY_WINDOW_SECONDS ) {
			return true;
		}
		return (int) ( $b['count'] ?? 0 ) < self::VERIFY_LIMIT;
	}

	private function consume_budget( object $session ): void {
		$b     = $session->get( self::SESSION_BUDGET_KEY );
		$fresh = ! is_array( $b ) || $this->now() - (int) ( $b['start'] ?? 0 ) >= self::VERIFY_WINDOW_SECONDS;
		$session->set(
			self::SESSION_BUDGET_KEY,
			array(
				'start' => $fresh ? $this->now() : (int) $b['start'],
				'count' => $fresh ? 1 : (int) ( $b['count'] ?? 0 ) + 1,
			)
		);
		$session->save_data();
	}

	/**
	 * `verified` → `unverified` si no cubre autoridad/URI o no hay origen https del agente;
	 * si se queda `verified`, `agentId` = `wba:<origen>#<keyId>`.
	 */
	private function bind_identity( array $result, array $components, array $labels, string $agent_header ): array {
		$result['agentId'] = '';
		if ( 'verified' !== $result['status'] ) {
			return $result;
		}
		$covers = false;
		foreach ( $labels as $label ) {
			if ( array_intersect( array( '@authority', '@target-uri' ), $components[ $label ] ) ) {
				$covers = true;
			}
		}
		$origin = self::agent_origin( $agent_header );
		if ( ! $covers || '' === $origin || '' === $result['keyId'] ) {
			$result['status'] = 'unverified';
			return $result;
		}
		$result['agentId'] = 'wba:' . $origin . '#' . $result['keyId'];
		return $result;
	}

	/** @return array<string,string[]> etiqueta ⇒ componentes cubiertos (minúsculas). */
	private static function covered_components( string $input ): array {
		$out = array();
		if ( preg_match_all( '/(?:^|,)\s*([A-Za-z*][A-Za-z0-9_.*\-]*)=\(([^)]*)\)/', $input, $m, PREG_SET_ORDER ) ) {
			foreach ( $m as $member ) {
				preg_match_all( '/"([^"]*)"/', $member[2], $names );
				$out[ $member[1] ] = array_map( 'strtolower', $names[1] );
			}
		}
		return $out;
	}

	/** @return string[] */
	private static function signature_labels( string $sig ): array {
		return preg_match_all( '/(?:^|,)\s*([A-Za-z*][A-Za-z0-9_.*\-]*)=:/', $sig, $m ) ? $m[1] : array();
	}

	/** Origen https normalizado del `Signature-Agent` (cadena o diccionario); '' si no hay. */
	private static function agent_origin( string $header ): string {
		if ( ! preg_match( '/https?:\/\/[^"\s,;]+/i', $header, $m ) ) {
			return '';
		}
		$parts = wp_parse_url( $m[0] );
		if ( ! is_array( $parts ) || 'https' !== strtolower( (string) ( $parts['scheme'] ?? '' ) ) || empty( $parts['host'] ) ) {
			return '';
		}
		return 'https://' . strtolower( $parts['host'] ) . ( isset( $parts['port'] ) ? ':' . $parts['port'] : '' );
	}

	/** Cabeceras de firma + las que cubre `Signature-Input` (`@authority` sale de Host). */
	private function collect_headers( array $server, string $input ): array {
		$names = array( 'signature', 'signature-input', 'signature-agent', 'content-digest', 'host' );
		if ( preg_match_all( '/\(([^)]*)\)/', $input, $lists ) ) {
			foreach ( $lists[1] as $list ) {
				if ( preg_match_all( '/"([^"]*)"/', $list, $covered ) ) {
					$plain = array_filter( $covered[1], static fn( $n ) => '' !== $n && '@' !== $n[0] );
					$names = array_merge( $names, array_map( 'strtolower', $plain ) );
				}
			}
		}
		$headers = array();
		foreach ( array_unique( array_diff( $names, self::NEVER_FORWARD ) ) as $name ) {
			$env   = strtoupper( str_replace( '-', '_', $name ) );
			$value = $server[ 'HTTP_' . $env ] ?? ( in_array( $env, array( 'CONTENT_TYPE', 'CONTENT_LENGTH' ), true ) ? ( $server[ $env ] ?? null ) : null );
			if ( is_string( $value ) && '' !== $value ) {
				$headers[ $name ] = substr( $value, 0, 4096 );
			}
		}
		// El Host que verifica la API es el del sitio, no el que manda el cliente.
		$headers['host'] = (string) wp_parse_url( $this->site_origin, PHP_URL_HOST ) . ( ( $port = wp_parse_url( $this->site_origin, PHP_URL_PORT ) ) ? ':' . $port : '' );
		return $headers;
	}

	/** @return array{status:string, provider:string, keyId:string, agentId:string} `error` = timeout/HTTP/JSON malo. */
	private function call_api( string $secret, array $payload ): array {
		$error    = array( 'status' => 'error', 'provider' => '', 'keyId' => '', 'agentId' => '' );
		$response = wp_remote_post(
			$this->api_base . self::ENDPOINT,
			array(
				'timeout' => self::TIMEOUT_SECONDS,
				'headers' => array(
					'Content-Type'          => 'application/json',
					'x-trusteed-s2s-secret' => $secret,
				),
				'body'    => wp_json_encode( $payload ),
			)
		);
		if ( is_wp_error( $response ) || 200 !== (int) wp_remote_retrieve_response_code( $response ) ) {
			return $error;
		}
		$body = json_decode( (string) wp_remote_retrieve_body( $response ), true );
		if ( ! is_array( $body ) || ! in_array( $body['verificationStatus'] ?? null, self::KNOWN_STATUSES, true ) ) {
			return $error;
		}
		return array(
			'status'   => $body['verificationStatus'],
			'provider' => substr( (string) ( $body['provider'] ?? '' ), 0, 200 ),
			'keyId'    => substr( (string) ( $body['keyId'] ?? '' ), 0, 200 ),
			'agentId'  => '',
		);
	}

	/** Pedido clásico: se crea después del hook de checkout, así que la meta se estampa al crearlo. */
	public static function stamp_next_classic_order( string $json ): void {
		if ( '' === $json ) {
			return;
		}
		add_action(
			'woocommerce_checkout_create_order',
			static function ( $order ) use ( $json ): void {
				if ( $order instanceof \WC_Order ) {
					$order->update_meta_data( self::META_KEY, $json );
				}
			},
			10,
			1
		);
	}
}
