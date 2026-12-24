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

	/**
	 * Lista CERRADA de lo que puede cubrir una firma para que se envíe a la API. Componentes derivados que el
	 * verificador sabe reconstruir y cabeceras sin credenciales. Cualquier otro componente (`cookie`,
	 * `authorization`, `x-*`, `@query-param`, `@scheme`...) hace que no se envíe nada y quede `unverified`.
	 * Web Bot Auth firma `@authority` y `signature-agent`, y admite `@method` y `@path`; `content-type` y `content-length` los admite el verificador. `content-digest` queda fuera: sin cuerpo el verificador responde `spoofed` a un agente legítimo.
	 */
	const ALLOWED_DERIVED = array( '@method', '@authority', '@target-uri', '@path', '@query' );
	const ALLOWED_HEADERS = array( 'signature-agent', 'content-type', 'content-length' );

	/** Variables de la petición que se leen (una a una, limpias) y se pasan a resolve()/capture(). */
	const MAX_VALUE = 4096;
	/** Clave que marca una petición cuya limpieza alteró algún valor. */
	const ALTERED   = 'ALTERED';
	const REQUEST_KEYS = array( 'REQUEST_METHOD', 'HTTP_SIGNATURE', 'HTTP_SIGNATURE_INPUT', 'HTTP_SIGNATURE_AGENT', 'HTTP_CONTENT_TYPE', 'HTTP_CONTENT_LENGTH', 'CONTENT_TYPE', 'CONTENT_LENGTH' );

	/** Lista CERRADA de parámetros de la query que pueden viajar a la API; el resto la deja `unverified`. */
	const QUERY_PARAMS         = array( 'wc-ajax', '_locale', 'add-to-cart', 'quantity', 'product_id', 'variation_id', 'orderby', 'paged' );
	const QUERY_NAME_UTM       = '/^utm_[a-z]{1,20}$/';
	const QUERY_VALUE          = '/^[A-Za-z0-9_.-]{0,64}$/';
	/** Un valor de `utm_*` empieza por letra: un número suelto podría ser un teléfono o un pedido. */
	const QUERY_VALUE_UTM      = '/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/';
	/** Una ruta que viaja solo tiene estos caracteres; sin `@` ni `%40`/`%25`, ni tramos de pedido, ni claves. */
	const PATH_ALLOWED         = '~^/[A-Za-z0-9_.%/+-]*$~';
	const PATH_PRIVATE_SEGMENT = '/^(order-received|order-pay|view-order|view-subscription|my-account|edit-account|lost-password|wc-api|wc_order_.*|eyJ.*|[0-9]+|[A-Za-z0-9]{24,})$/i';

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
	 * Lee de `$_SERVER` solo lo que usa la verificación, una variable a una y ya limpia: las cabeceras por
	 * {@see clean_header_value()} y la dirección por `esc_url_raw`, que conserva los `%xx`.
	 *
	 * @return array<string,string>
	 */
	public static function read_request(): array {
		$out = array();
		foreach ( array_merge( self::REQUEST_KEYS, array( 'REQUEST_URI' ) ) as $key ) {
			$value = self::server_value( $key );
			if ( null === $value ) {
				$out[ self::ALTERED ] = '1';
			} elseif ( '' !== $value ) {
				$out[ $key ] = $value;
			}
		}
		return $out;
	}

	/**
	 * Una variable de `$_SERVER` ya limpia en la misma lectura. La dirección con `esc_url_raw` (conserva los `%xx`) y
	 * lo demás con `wp_strip_all_tags` (tampoco toca un `%xx`). Si la limpieza altera el valor, devuelve null y la
	 * petición no se verifica: nunca se envía un valor alterado.
	 */
	private static function server_value( string $name ): ?string {
		if ( ! isset( $_SERVER[ $name ] ) || ! is_string( $_SERVER[ $name ] ) ) {
			return '';
		}
		if ( 'REQUEST_URI' === $name ) {
			$clean = esc_url_raw( wp_unslash( $_SERVER[ $name ] ) );
			$plain = wp_strip_all_tags( wp_unslash( $_SERVER[ $name ] ) );
			return $clean === $plain && strlen( $clean ) <= self::MAX_VALUE ? $clean : null;
		}
		// Sin limpiar nada: o el valor es ASCII imprimible sin `<` y de largo razonable, tal cual, o no se envía.
		$value = filter_var( wp_unslash( $_SERVER[ $name ] ), FILTER_VALIDATE_REGEXP, array( 'options' => array( 'regexp' => '/^[\x20-\x3B\x3D-\x7E]{0,' . self::MAX_VALUE . '}$/D' ) ) );
		return is_string( $value ) ? $value : null;
	}

	/**
	 * Solo llama con las tres cabeceras (Signature, Signature-Input, Signature-Agent) y una
	 * etiqueta común: sin eso la API no puede verificar nada y cada llamada gastaría cupo
	 * de la tienda (DoS del cupo S2S). `verified` solo se concede si la firma cubre
	 * `@authority` o `@target-uri` (si no, un replay contra otro host valdría) y hay un
	 * origen https en `Signature-Agent` al que atar la identidad.
	 *
	 * @param array $server Lo que devuelve {@see read_request()}.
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
		if ( array() === $labels || ( '' === $uri && ! isset( $server[ self::ALTERED ] ) ) ) {
			return null;
		}

		$key = sha1( $input . "\n" . $sig . "\n" . $agent );
		if ( null !== $this->cache && $this->cache['key'] === $key ) {
			return $this->cache['result'];
		}

		// Lista cerrada: si la firma cubre algo fuera de ella, la dirección no es enviable o la limpieza alteró algún
		// valor, no se envía nada.
		$url = isset( $server[ self::ALTERED ] ) ? null : $this->sendable_url( $uri, $components );
		if ( null === $url || ! self::only_allowed_components( $components ) ) {
			$result = array( 'status' => 'unverified', 'provider' => '', 'keyId' => '', 'agentId' => '' );
			$this->cache = array( 'key' => $key, 'result' => $result );
			return $result;
		}

		$secret = is_callable( $this->embed_secret ) ? (string) ( $this->embed_secret )() : (string) $this->embed_secret;
		if ( '' === $secret ) {
			return null;
		}
		$result = $this->call_api(
			$secret,
			array(
				'merchant_id' => $this->merchant_id,
				'method'      => strtoupper( (string) ( $server['REQUEST_METHOD'] ?? 'POST' ) ),
				'url'         => $url,
				'headers'     => $this->collect_headers( $server, $components ),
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
	 * @param array $server Lo que devuelve {@see read_request()}.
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
				// Cada componente es `"nombre"` con parámetros opcionales (`;key="sig1"`). Solo `signature-agent;key=` se
				// admite; cualquier otro parámetro deja el componente como `nombre;parámetros`, fuera de la lista cerrada.
				preg_match_all( '/"([^"]*)"((?:;[A-Za-z0-9_*.\-]+(?:=(?:"[^"]*"|[^\s;)]+))?)*)/', $member[2], $items, PREG_SET_ORDER );
				$names = array();
				foreach ( $items as $item ) {
					$name = strtolower( $item[1] );
					$extra = $item[2];
					$keyed_agent = 'signature-agent' === $name && 1 === preg_match( '/^;key="[^"]*"$/', $extra );
					$names[] = '' === $extra || $keyed_agent ? $name : $name . $extra;
				}
				$out[ $member[1] ] = $names;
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

	/** @param array<string,string[]> $components */
	private static function only_allowed_components( array $components ): bool {
		foreach ( $components as $names ) {
			foreach ( $names as $name ) {
				if ( ! in_array( $name, self::ALLOWED_DERIVED, true ) && ! in_array( $name, self::ALLOWED_HEADERS, true ) ) {
					return false;
				}
			}
		}
		return true;
	}

	/**
	 * Dirección que se manda a la API: esquema y host del sitio. La ruta solo si la firma la cubre (`@path` o
	 * `@target-uri`) y es enviable; la query solo si la cubre (`@query` o `@target-uri`) y todos sus parámetros están
	 * en la lista cerrada. Cubierta y no enviable: null (la petición queda `unverified`).
	 *
	 * @param array<string,string[]> $components
	 */
	private function sendable_url( string $uri, array $components ): ?string {
		$target = wp_parse_url( $uri );
		$path   = is_array( $target ) && isset( $target['path'] ) && '' !== $target['path'] ? $target['path'] : '/';
		$query  = is_array( $target ) && isset( $target['query'] ) ? (string) $target['query'] : '';
		$cover  = array_unique( array_merge( array(), ...array_values( $components ) ) );
		$url    = $this->site_origin;
		if ( array() !== array_intersect( array( '@path', '@target-uri' ), $cover ) ) {
			if ( self::on_private_wc_page() || ! self::path_is_sendable( $path ) ) {
				return null;
			}
			$url .= $path;
		} else {
			$url .= '/';
		}
		if ( '' === $query || array() === array_intersect( array( '@query', '@target-uri' ), $cover ) ) {
			return $url;
		}
		return self::query_is_sendable( $query ) ? $url . '?' . $query : null;
	}

	/**
	 * Cuenta o paso del pedido de WooCommerce (con la dirección traducida que tenga la tienda). Solo vale con la
	 * consulta ya resuelta: en REST y AJAX no, y ahí manda la lista cerrada de la ruta.
	 */
	private static function on_private_wc_page(): bool {
		if ( ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || ( function_exists( 'wp_doing_ajax' ) && wp_doing_ajax() ) || ! did_action( 'wp' ) ) {
			return false;
		}
		return ( function_exists( 'is_account_page' ) && is_account_page() ) || ( function_exists( 'is_wc_endpoint_url' ) && is_wc_endpoint_url() );
	}

	private static function path_is_sendable( string $path ): bool {
		if ( 1 !== preg_match( self::PATH_ALLOWED, $path ) || 1 === preg_match( '/%(40|25)/i', $path ) ) {
			return false;
		}
		foreach ( explode( '/', $path ) as $segment ) {
			if ( 1 === preg_match( self::PATH_PRIVATE_SEGMENT, $segment ) ) {
				return false;
			}
		}
		return true;
	}

	private static function query_is_sendable( string $query ): bool {
		foreach ( explode( '&', $query ) as $pair ) {
			$parts = explode( '=', $pair, 2 );
			$is_utm = 1 === preg_match( self::QUERY_NAME_UTM, $parts[0] );
			$known  = $is_utm || in_array( $parts[0], self::QUERY_PARAMS, true );
			if ( ! $known || 1 !== preg_match( $is_utm ? self::QUERY_VALUE_UTM : self::QUERY_VALUE, $parts[1] ?? '' ) ) {
				return false;
			}
		}
		return true;
	}

	/**
	 * Cabeceras que viajan: las tres de firma y las de la lista cerrada que la firma
	 * cubra (`@authority` sale del Host del sitio, no del que manda el cliente).
	 *
	 * @param array<string,string[]> $components
	 */
	private function collect_headers( array $server, array $components ): array {
		$names = array( 'signature', 'signature-input', 'signature-agent' );
		foreach ( $components as $covered ) {
			$names = array_merge( $names, array_intersect( $covered, self::ALLOWED_HEADERS ) );
		}
		$headers = array();
		foreach ( array_unique( $names ) as $name ) {
			$env   = strtoupper( str_replace( '-', '_', $name ) );
			$value = $server[ 'HTTP_' . $env ] ?? ( in_array( $env, array( 'CONTENT_TYPE', 'CONTENT_LENGTH' ), true ) ? ( $server[ $env ] ?? null ) : null );
			if ( is_string( $value ) && '' !== $value ) {
				$headers[ $name ] = substr( $value, 0, 4096 );
			}
		}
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
