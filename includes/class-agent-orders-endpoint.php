<?php
/**
 * Endpoints REST `trusteed/v1` para que Trusteed cree y cobre pedidos de agente
 * en esta tienda.
 *
 *   POST /wp-json/trusteed/v1/quote                  presupuesto con el motor de Woo
 *   POST /wp-json/trusteed/v1/orders                 crea el pedido (idempotente)
 *   POST /wp-json/trusteed/v1/orders/{id}/paid       confirma el pago y descuenta stock
 *
 * Apagados por defecto: sin `trusteed_agent_orders_enabled = yes` no se registra
 * ninguna ruta (404). Autenticación: ver Trusteed_Agent_Request_Auth.
 *
 * Esta clase decide (validar, idempotencia, comparar totales, reglas, pagado);
 * todo lo que toca WooCommerce está detrás de un «puerto»
 * (Trusteed_Agent_Woo_Adapter en producción, un doble en las pruebas):
 *   quote(array $input): array|WP_Error
 *   find_order_by_trusteed_id(string): ?array
 *   get_order(int): ?array
 *   create_order(array $input): array|WP_Error
 *   evaluate_rules(int $order_id, ?string $agent_did, ?string $identity_level = null): 'ALLOW'|'BLOCK'|'UNAVAILABLE'
 *   last_agent_reason(): ?array  (opcional, 2.5.2: motivo del último BLOCK)
 *   delete_order(int): void
 *   complete_payment(int $order_id, string $payment_reference, string $payment_method = '', ?array $approval = null): void  (2.5.13: `approval` = nota del pedido)
 *   hold_for_review(int $order_id, string $note): void
 * Un pedido viaja como array: id, number, status, total_cents, currency,
 * trusteed_order_id, is_paid, transaction_id.
 *
 * @package Trusteed
 * @since   2.4.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/class-agent-order-note.php';

final class Trusteed_Agent_Orders_Endpoint {

	public const REST_NAMESPACE = 'trusteed/v1';
	public const OPTION_ENABLED = 'trusteed_agent_orders_enabled';
	public const SIGNATURE_HEADER = 'x_trusteed_signature';

	private const PAYREF_LOCK_PREFIX = 'trusteed_payref_lock_';

	/** @var object */
	private $port;

	/** @var callable */
	private $secret_provider;

	/** @var callable */
	private $clock;

	/** @var Trusteed_Payment_Verifier|null */
	private $verifier;

	/**
	 * @param object        $port            Puerto Woo (ver cabecera).
	 * @param callable      $secret_provider Devuelve el secreto de instalación en claro ('' si no hay).
	 * @param callable|null $clock           Devuelve el unix actual (inyectable en pruebas).
	 * @param Trusteed_Payment_Verifier|null $verifier Comprueba el cobro con el PSP; sin él `/paid` responde 503 y no completa.
	 */
	public function __construct( $port, callable $secret_provider, ?callable $clock = null, ?Trusteed_Payment_Verifier $verifier = null ) {
		$this->verifier        = $verifier;
		$this->port            = $port;
		$this->secret_provider = $secret_provider;
		$this->clock           = $clock ?? static function (): int {
			return time();
		};
	}

	/**
	 * Construye el endpoint de producción y engancha `rest_api_init`.
	 *
	 * @param Trusteed_Checkout_Enforcer|null $enforcer Evaluador de reglas locales (null ⇒ cierra con 503).
	 * @return void
	 */
	public static function boot( $enforcer ): void {
		require_once __DIR__ . '/class-agent-woo-adapter.php';
		require_once __DIR__ . '/class-agent-order-note.php';
		require_once __DIR__ . '/class-payment-verifier.php';
		require_once __DIR__ . '/class-payref-lock.php';
		require_once __DIR__ . '/class-stripe-sync.php';
		require_once __DIR__ . '/class-paypal-sync.php';
		$endpoint = new self(
			new Trusteed_Agent_Woo_Adapter( $enforcer ),
			static function (): string {
				$raw = (string) Trusteed_Options::get_option( 'enforcement_hmac_secret', '' );
				return Trusteed_Crypto_Helper::decrypt( $raw );
			},
			null,
			self::production_verifier()
		);
		add_action( 'rest_api_init', array( $endpoint, 'register_routes' ) );
	}

	/**
	 * Verificador de producción: credenciales del propio comercio (Stripe y PPCP)
	 * y «referencia ya usada» sobre `_transaction_id` de los demás pedidos.
	 *
	 * @return Trusteed_Payment_Verifier
	 */
	private static function production_verifier(): Trusteed_Payment_Verifier {
		return new Trusteed_Payment_Verifier(
			null,
			static function (): string {
				$settings = get_option( Trusteed_Stripe_Sync::STRIPE_SETTINGS_OPTION, array() );
				$creds    = Trusteed_Stripe_Sync::read_local_verification_credentials( is_array( $settings ) ? $settings : array() );
				return null === $creds ? '' : $creds['secret_key'];
			},
			static function (): ?array {
				$common = get_option( Trusteed_PayPal_Sync::PPCP_COMMON_OPTION, false );
				$legacy = get_option( Trusteed_PayPal_Sync::PPCP_LEGACY_OPTION, array() );
				return Trusteed_PayPal_Sync::read_credentials( is_array( $common ) ? $common : null, is_array( $legacy ) ? $legacy : array() );
			},
			static function ( string $reference, int $order_id ): bool {
				return self::reference_in_use( $reference, $order_id, 'wc_get_orders' );
			}
		);
	}

	/**
	 * @return bool
	 */
	public function is_enabled(): bool {
		return 'yes' === get_option( self::OPTION_ENABLED, 'no' );
	}

	/**
	 * Guarda el interruptor del comercio (Ajustes). Sólo el comercio lo activa: con capacidad
	 * `manage_woocommerce` y el nonce del formulario de Ajustes; nada remoto escribe esta opción.
	 * Sólo acepta `yes`/`no`; sin el campo, o si el valor enviado es el que se cargó (`trusteed_agent_orders_original`), no toca nada.
	 *
	 * @param array<string,mixed> $post Normalmente $_POST.
	 * @return bool true si guardó.
	 */
	public static function save_setting( array $post ): bool {
		$nonce = $post['trusteed_failure_mode_nonce'] ?? null;
		$value = $post['trusteed_agent_orders_enabled'] ?? null;
		if ( ! current_user_can( 'manage_woocommerce' ) || ! is_scalar( $nonce ) || ! is_scalar( $value ) ) {
			return false;
		}
		if ( ! wp_verify_nonce( sanitize_text_field( wp_unslash( (string) $nonce ) ), 'trusteed_failure_mode_save' ) ) {
			return false;
		}
		$value = sanitize_text_field( wp_unslash( (string) $value ) );
		if ( 'yes' !== $value && 'no' !== $value ) {
			return false;
		}
		// El select viaja siempre: una pestaña antigua no debe deshacer un cambio hecho en otra.
		$original = $post['trusteed_agent_orders_original'] ?? null;
		if ( is_scalar( $original ) && sanitize_text_field( wp_unslash( (string) $original ) ) === $value ) {
			return false;
		}
		update_option( self::OPTION_ENABLED, $value );
		return true;
	}

	/**
	 * Registra las rutas sólo si la opción está en `yes`.
	 *
	 * @return void
	 */
	public function register_routes(): void {
		if ( ! $this->is_enabled() ) {
			return;
		}
		$common = array(
			'methods'             => 'POST',
			'permission_callback' => array( $this, 'authorize' ),
		);
		register_rest_route( self::REST_NAMESPACE, '/quote', $common + array( 'callback' => array( $this, 'handle_quote' ) ) );
		register_rest_route( self::REST_NAMESPACE, '/orders', $common + array( 'callback' => array( $this, 'handle_create_order' ) ) );
		register_rest_route( self::REST_NAMESPACE, '/orders/(?P<id>\d+)/paid', $common + array( 'callback' => array( $this, 'handle_paid' ) ) );
	}

	/**
	 * permission_callback: firma HMAC + ventana + anti-replay. 401 sin detalle.
	 *
	 * @param object $request Petición REST.
	 * @return true|WP_Error
	 */
	public function authorize( $request ) {
		if ( ! $this->is_enabled() ) {
			return new WP_Error( 'rest_no_route', 'No route was found matching the URL and request method.', array( 'status' => 404 ) );
		}
		$deny = new WP_Error( 'trusteed_unauthorized', 'Unauthorized', array( 'status' => 401 ) );
		try {
			$secret = (string) call_user_func( $this->secret_provider );
		} catch ( \Throwable $e ) {
			return $deny;
		}
		$header = (string) $request->get_header( self::SIGNATURE_HEADER );
		$now    = (int) call_user_func( $this->clock );
		if ( ! Trusteed_Agent_Request_Auth::verify( $header, (string) $request->get_body(), $secret, $now ) ) {
			return $deny;
		}
		// Sólo una firma ya verificada entra en el registro anti-replay.
		if ( ! Trusteed_Agent_Request_Auth::register_use( $header ) ) {
			return $deny;
		}
		return true;
	}

	// ── POST /quote ──────────────────────────────────────────────────────────

	/**
	 * @param object $request Petición REST.
	 * @return WP_REST_Response
	 */
	public function handle_quote( $request ) {
		if ( ! $this->is_enabled() ) {
			return self::not_found();
		}
		$body  = self::json_body( $request );
		$input = self::normalize_input( $body );
		if ( null === $input ) {
			return self::error( 400, 'invalid_request', 'Invalid quote request.' );
		}
		try {
			$quote = $this->port->quote( $input );
		} catch ( \Throwable $e ) {
			return $this->internal_error( 'quote', $e );
		}
		if ( $quote instanceof WP_Error ) {
			return self::from_wp_error( $quote );
		}
		$quote['quote_hash'] = self::quote_hash( $quote );
		return new WP_REST_Response( $quote, 200 );
	}

	// ── POST /orders ─────────────────────────────────────────────────────────

	/**
	 * @param object $request Petición REST.
	 * @return WP_REST_Response
	 */
	public function handle_create_order( $request ) {
		if ( ! $this->is_enabled() ) {
			return self::not_found();
		}
		$body  = self::json_body( $request );
		$input = self::normalize_input( $body );
		$tid   = isset( $body['trusteed_order_id'] ) && is_string( $body['trusteed_order_id'] ) ? $body['trusteed_order_id'] : '';
		$sid   = isset( $body['checkout_session_id'] ) && is_string( $body['checkout_session_id'] ) ? $body['checkout_session_id'] : '';
		$exp   = $body['expected_total_cents'] ?? null;
		if (
			null === $input
			|| 1 !== preg_match( '/^[A-Za-z0-9_\-]{1,64}$/', $tid )
			|| 1 !== preg_match( '/^[A-Za-z0-9_\-]{1,128}$/', $sid )
			|| ! is_int( $exp ) || $exp < 0
		) {
			return self::error( 400, 'invalid_request', 'Invalid order request.' );
		}
		$did = isset( $body['agent_did'] ) && is_string( $body['agent_did'] ) && 1 === preg_match( '/^[A-Za-z0-9:._%\-]{1,256}$/', $body['agent_did'] )
			? $body['agent_did']
			: null;
		// 2.5.1: nivel de identidad que resolvió Trusteed; sólo los cuatro valores del vocabulario.
		$level = isset( $body['agent_identity_level'] ) && is_string( $body['agent_identity_level'] )
			&& in_array( $body['agent_identity_level'], Trusteed_Checkout_Enforcer::IDENTITY_LEVELS, true )
			? $body['agent_identity_level']
			: null;

		$input['trusteed_order_id']   = $tid;
		$input['checkout_session_id'] = $sid;
		$input['agent_did']           = $did;
		$input['agent_identity_level'] = $level;

		// Idempotencia: el mismo trusteed_order_id nunca crea dos pedidos. El cerrojo es atómico
		// (INSERT IGNORE, como el de /paid).
		$lock_key = self::PAYREF_LOCK_PREFIX . 'order_' . $tid;
		$token    = null;
		try {
			$token = Trusteed_Payref_Lock::acquire( $lock_key );
			if ( null === $token ) {
				return self::error( 409, 'in_progress', 'This order is already being created.' );
			}
			// Se busca DENTRO del cerrojo: quien lo tenía antes pudo terminar de crear el pedido.
			$existing = $this->port->find_order_by_trusteed_id( $tid );
			if ( null !== $existing ) {
				// Control extra: id, importe y moneda del pedido que ya existía. Si no cuadra no se devuelve nada (ni datos suyos).
				$currency_sent = isset( $body['currency'] ) && is_string( $body['currency'] ) ? strtoupper( $body['currency'] ) : null;
				if (
					(string) ( $existing['trusteed_order_id'] ?? '' ) !== $tid
					|| (int) ( $existing['total_cents'] ?? -1 ) !== $exp
					|| ( null !== $currency_sent && strtoupper( (string) ( $existing['currency'] ?? '' ) ) !== $currency_sent )
				) {
					$this->log( 'warning', sprintf( 'existing_order_mismatch trusteed_order_id=%s', $tid ) );
					return self::error( 409, 'order_mismatch', 'The existing order does not match this request.' );
				}
				return new WP_REST_Response( self::order_payload( $existing ), 200 );
			}
			return $this->create_and_validate( $input, $exp );
		} catch ( \Throwable $e ) {
			return $this->internal_error( 'create_order', $e );
		} finally {
			// Sólo suelta el cerrojo quien lo tomó: otra petición en curso lo conserva.
			if ( null !== $token ) {
				Trusteed_Payref_Lock::release( $lock_key, $token );
			}
		}
	}

	/**
	 * @param array<string,mixed> $input Entrada normalizada.
	 * @param int                 $expected_total_cents Total que Trusteed aprobó.
	 * @return WP_REST_Response
	 */
	private function create_and_validate( array $input, int $expected_total_cents ) {
		$order = $this->port->create_order( $input );
		if ( $order instanceof WP_Error ) {
			return self::from_wp_error( $order );
		}
		$id = (int) $order['id'];

		// El total que Woo ha calculado manda: si no es el aprobado, el pedido no vale.
		if ( (int) $order['total_cents'] !== $expected_total_cents ) {
			$this->port->delete_order( $id );
			$this->log( 'warning', sprintf( 'total_mismatch trusteed_order_id=%s', $input['trusteed_order_id'] ) );
			return new WP_REST_Response(
				array(
					'error' => array(
						'code'                 => 'total_mismatch',
						'message'              => 'The order total differs from the approved total.',
						'expected_total_cents' => $expected_total_cents,
						'actual_total_cents'   => (int) $order['total_cents'],
					),
				),
				409
			);
		}

		// Reglas locales del comerciante, evaluadas a mano (aquí no hay checkout).
		$decision = (string) $this->port->evaluate_rules( $id, $input['agent_did'], $input['agent_identity_level'] );
		if ( 'ALLOW' !== $decision ) {
			$this->port->delete_order( $id );
			if ( 'BLOCK' === $decision ) {
				$reason = method_exists( $this->port, 'last_agent_reason' ) ? $this->port->last_agent_reason() : null;
				return self::rule_blocked( is_array( $reason ) ? $reason : null );
			}
			return self::error( 503, 'rules_unavailable', 'The order could not be verified right now.' );
		}
		return new WP_REST_Response( self::order_payload( $order ), 201 );
	}

	// ── POST /orders/{id}/paid ───────────────────────────────────────────────

	/**
	 * @param object $request Petición REST.
	 * @return WP_REST_Response
	 */
	public function handle_paid( $request ) {
		if ( ! $this->is_enabled() ) {
			return self::not_found();
		}
		$body = self::json_body( $request );
		$ref  = isset( $body['payment_reference'] ) && is_string( $body['payment_reference'] ) ? $body['payment_reference'] : '';
		$amt  = $body['amount_cents'] ?? null;
		$cur  = isset( $body['currency'] ) && is_string( $body['currency'] ) ? strtoupper( $body['currency'] ) : '';
		$id   = (int) $request->get_param( 'id' );
		// Rail del cobro: ausente = Stripe (referencia `pi_…`); 'paypal' = `captureId` de PayPal.
		$method = array_key_exists( 'payment_method', $body ) ? $body['payment_method'] : '';
		if ( ! is_string( $method ) || ! in_array( $method, array( '', 'paypal' ), true ) || ! self::is_valid_payment_reference( $ref, $method ) || ! is_int( $amt ) || $amt < 0 || 1 !== preg_match( '/^[A-Z]{3}$/', $cur ) || $id <= 0 ) {
			return self::error( 400, 'invalid_request', 'Invalid payment confirmation.' );
		}
		try {
			$order = $this->port->get_order( $id );
			if ( null === $order || '' === (string) ( $order['trusteed_order_id'] ?? '' ) ) {
				return self::error( 404, 'order_not_found', 'Order not found.' );
			}
			if ( ! empty( $order['is_paid'] ) ) {
				if ( (string) $order['transaction_id'] === $ref ) {
					return new WP_REST_Response( self::order_payload( $order ) + array( 'already_paid' => true ), 200 );
				}
				return self::error( 409, 'already_paid', 'The order is already paid with a different reference.' );
			}
			if ( ! in_array( (string) $order['status'], array( 'pending', 'on-hold', 'failed' ), true ) ) {
				return self::error( 409, 'order_not_payable', 'The order is not in a payable state.' );
			}
			if ( (int) $order['total_cents'] !== $amt || strtoupper( (string) $order['currency'] ) !== $cur ) {
				$note = sprintf(
					'Trusteed: payment %s does not match the order (paid %d %s, order %d %s). Review before fulfilling.',
					$ref,
					$amt,
					$cur,
					(int) $order['total_cents'],
					(string) $order['currency']
				);
				$this->port->hold_for_review( $id, $note );
				$this->log( 'warning', sprintf( 'payment_mismatch order=%d', $id ) );
				return self::error( 409, 'payment_mismatch', 'The paid amount does not match the order; it was put on hold for review.' );
			}
			// Candado por referencia: comprobar «referencia ya usada», verificar y completar no es
			// atómico, y dos /paid concurrentes con el mismo cobro pasarían los dos.
			$lock = self::PAYREF_LOCK_PREFIX . sha1( $method . ':' . $ref );
			$token = Trusteed_Payref_Lock::acquire( $lock );
			if ( null === $token ) {
				return self::error( 503, 'payment_verification_unavailable', 'The payment could not be verified right now.' );
			}
			try {
				// El cobro se comprueba con el PSP del comercio: la firma de Trusteed no basta.
				$denied = $this->verify_with_psp( $id, $ref, $method, $amt, $cur );
				if ( null !== $denied ) {
					return $denied;
				}
				// 2.5.13 (AB4): aprobación registrada → nota privada del pedido. Ausente o con forma errónea = sin nota,
				// como antes. No es un error de la petición: el cobro ya está verificado.
				$approval = Trusteed_Agent_Order_Note::sanitize_approval( $body['approval'] ?? null );
				$this->port->complete_payment( $id, $ref, $method, $approval );
			} finally {
				Trusteed_Payref_Lock::release( $lock, $token );
			}
			$fresh = $this->port->get_order( $id ) ?? $order;
			return new WP_REST_Response( self::order_payload( $fresh ), 200 );
		} catch ( \Throwable $e ) {
			return $this->internal_error( 'paid', $e );
		}
	}

	/**
	 * ¿Otro pedido distinto de $order_id usa ya esta referencia de pago? El gateway
	 * de Stripe guarda el PaymentIntent en `_stripe_intent_id` y en `_transaction_id`
	 * el cargo, así que se mira en los dos sitios.
	 *
	 * @param string   $reference Referencia de pago.
	 * @param int      $order_id  Pedido que se quiere pagar.
	 * @param callable $finder    `wc_get_orders` o un doble.
	 * @param callable $load      `wc_get_order` o un doble.
	 * @return bool
	 */
	public static function reference_in_use( string $reference, int $order_id, callable $finder, ?callable $load = null ): bool {
		$load    = $load ?? 'wc_get_order';
		$queries = array(
			array( 'transaction_id' => $reference ),
			// Works with both WooCommerce order storages; the match is verified below.
			// Plugin Check slow-query warnings (meta_query, meta_key, meta_value): a payment reference has no indexed column,
			// so it is a meta lookup; it runs once per payment confirmation and reads one row.
			// `exclude` (PostNotIn_exclude): the order being paid must not match itself; it excludes a single id.
			array(
				'meta_query' => array(
					array(
						'key'   => '_stripe_intent_id',
						'value' => $reference,
					),
				),
				'meta_key'   => '_stripe_intent_id',
				'meta_value' => $reference,
			),
		);
		foreach ( $queries as $query ) {
			$ids = call_user_func(
				$finder,
				$query + array(
					'exclude' => array( $order_id ),
					'limit'   => 1,
					'return'  => 'ids',
				)
			);
			foreach ( is_array( $ids ) ? $ids : array() as $id ) {
				$other = (int) $id !== $order_id ? call_user_func( $load, (int) $id ) : null;
				if ( is_object( $other ) && ( (string) $other->get_transaction_id() === $reference || (string) $other->get_meta( '_stripe_intent_id', true ) === $reference ) ) {
					return true;
				}
			}
		}
		return false;
	}

	/**
	 * null ⇒ el PSP confirma el cobro. Si no, la respuesta a devolver: el pedido
	 * queda en espera, nunca pagado. Sin verificador, tampoco se completa.
	 *
	 * @param int    $id     Pedido.
	 * @param string $ref    Referencia de pago.
	 * @param string $method '' (Stripe) o 'paypal'.
	 * @param int    $amt    Importe en céntimos.
	 * @param string $cur    Moneda.
	 * @return WP_REST_Response|null
	 */
	private function verify_with_psp( int $id, string $ref, string $method, int $amt, string $cur ) {
		if ( null === $this->verifier ) {
			$this->log( 'error', sprintf( 'payment_verifier_missing order=%d', $id ) );
			return self::error( 503, 'payment_verification_unavailable', 'The payment could not be verified right now.' );
		}
		$check = $this->verifier->verify( $method, $ref, $amt, $cur, $id );
		if ( $check['ok'] ) {
			return null;
		}
		$reason = $check['reason'];
		$this->port->hold_for_review(
			$id,
			sprintf( 'Trusteed: payment %s could not be verified with the payment provider (%s). Do not fulfil until reviewed.', $ref, $reason )
		);
		$this->log( 'warning', sprintf( 'payment_not_verified order=%d reason=%s', $id, $reason ) );
		// Transitorio o de configuración del comercio: la cola de /paid reintenta.
		if ( in_array( $reason, array( 'psp_unreachable', 'no_credentials' ), true ) ) {
			return self::error( 503, 'payment_verification_unavailable', 'The payment could not be verified right now.' );
		}
		return self::error( 409, 'payment_not_verified', 'The payment provider does not confirm this payment; the order was put on hold for review.' );
	}

	// ── helpers ──────────────────────────────────────────────────────────────

	/**
	 * La referencia de pago debe casar con el rail declarado: un PaymentIntent
	 * de Stripe (`pi_…`) sin método, o un `captureId` de PayPal (mayúsculas y
	 * dígitos, 10–30) con `payment_method = paypal`. Nunca una por la otra.
	 *
	 * @param string $ref    Referencia recibida.
	 * @param string $method '' (Stripe) o 'paypal'.
	 * @return bool
	 */
	private static function is_valid_payment_reference( string $ref, string $method ): bool {
		if ( 'paypal' === $method ) {
			return 1 === preg_match( '/^[A-Z0-9]{10,30}$/', $ref );
		}
		return 1 === preg_match( '/^pi_[A-Za-z0-9_]{1,200}$/', $ref );
	}

	/**
	 * @param array<string,mixed> $order Pedido del puerto.
	 * @return array<string,mixed>
	 */
	private static function order_payload( array $order ): array {
		$payload = array(
			'order_id'     => (int) $order['id'],
			'order_number' => (string) $order['number'],
			'total_cents'  => (int) $order['total_cents'],
			'currency'     => (string) $order['currency'],
			'status'       => (string) $order['status'],
			// El servidor lo usa para comprobar que el pedido devuelto es el que pidió.
			'trusteed_order_id' => (string) ( $order['trusteed_order_id'] ?? '' ),
		);
		// Enlace para que una persona pague el pedido; solo mientras sigue pendiente de pago.
		$url = $order['payment_url'] ?? null;
		if ( 'pending' === $payload['status'] && is_string( $url ) && '' !== $url ) {
			$payload['payment_url'] = $url;
		}
		return $payload;
	}

	/**
	 * @param object $request Petición REST.
	 * @return array<string,mixed>
	 */
	private static function json_body( $request ): array {
		$decoded = json_decode( (string) $request->get_body(), true );
		return is_array( $decoded ) ? $decoded : array();
	}

	/**
	 * Valida y normaliza la entrada común a /quote y /orders. null ⇒ inválida.
	 *
	 * @param array<string,mixed> $body Cuerpo decodificado.
	 * @return array<string,mixed>|null
	 */
	private static function normalize_input( array $body ): ?array {
		$lines = $body['lines'] ?? null;
		if ( ! is_array( $lines ) || array() === $lines || count( $lines ) > 100 ) {
			return null;
		}
		$out_lines = array();
		foreach ( $lines as $line ) {
			if ( ! is_array( $line ) ) {
				return null;
			}
			$pid = $line['product_id'] ?? null;
			$vid = $line['variation_id'] ?? 0;
			$qty = $line['qty'] ?? null;
			if ( ! is_int( $pid ) || $pid <= 0 || ! is_int( $vid ) || $vid < 0 || ! is_int( $qty ) || $qty < 1 || $qty > 999 ) {
				return null;
			}
			$out_lines[] = array(
				'product_id'   => $pid,
				'variation_id' => $vid,
				'qty'          => $qty,
			);
		}
		$coupons = array();
		foreach ( (array) ( $body['coupons'] ?? array() ) as $code ) {
			if ( ! is_string( $code ) || '' === $code || strlen( $code ) > 64 ) {
				return null;
			}
			$coupons[] = sanitize_text_field( $code );
		}
		$method = $body['shipping_method_id'] ?? null;
		if ( null !== $method && ( ! is_string( $method ) || 1 !== preg_match( '/^[A-Za-z0-9_:\-.]{1,128}$/', $method ) ) ) {
			return null;
		}
		return array(
			'lines'              => $out_lines,
			'coupons'            => $coupons,
			'shipping_method_id' => $method,
			'shipping_address'   => self::normalize_address( $body['shipping_address'] ?? array() ),
			'billing_address'    => self::normalize_address( $body['billing_address'] ?? ( $body['shipping_address'] ?? array() ) ),
			'email'              => isset( $body['email'] ) && is_string( $body['email'] ) ? sanitize_text_field( $body['email'] ) : '',
		);
	}

	/**
	 * @param mixed $address Dirección cruda.
	 * @return array<string,string>
	 */
	private static function normalize_address( $address ): array {
		$out = array();
		if ( ! is_array( $address ) ) {
			return $out;
		}
		foreach ( array( 'first_name', 'last_name', 'company', 'address_1', 'address_2', 'city', 'state', 'postcode', 'country', 'phone', 'email' ) as $key ) {
			if ( isset( $address[ $key ] ) && is_string( $address[ $key ] ) ) {
				$out[ $key ] = sanitize_text_field( $address[ $key ] );
			}
		}
		return $out;
	}

	/**
	 * sha256 de la forma canónica (claves ordenadas, sin escapes) de lo devuelto.
	 *
	 * @param array<string,mixed> $quote Presupuesto sin `quote_hash`.
	 * @return string
	 */
	public static function quote_hash( array $quote ): string {
		unset( $quote['quote_hash'] );
		return hash( 'sha256', (string) json_encode( self::canonical( $quote ), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ) );
	}

	/**
	 * @param mixed $value Valor.
	 * @return mixed
	 */
	private static function canonical( $value ) {
		if ( ! is_array( $value ) ) {
			return $value;
		}
		$is_list = array_keys( $value ) === range( 0, count( $value ) - 1 );
		if ( ! $is_list ) {
			ksort( $value );
		}
		foreach ( $value as $k => $v ) {
			$value[ $k ] = self::canonical( $v );
		}
		return $value;
	}

	private static function not_found(): WP_REST_Response {
		return self::error( 404, 'rest_no_route', 'No route was found matching the URL and request method.' );
	}

	private static function error( int $status, string $code, string $message ): WP_REST_Response {
		return new WP_REST_Response( array( 'error' => array( 'code' => $code, 'message' => $message ) ), $status );
	}

	/**
	 * 422 con el motivo para el agente. `public_reason` es el mismo texto que `reason`
	 * (el cliente de Trusteed lee ese nombre). Sin motivo (servidor antiguo) no se inventa nada.
	 *
	 * @param array<string,string>|null $reason agent_reason ya saneado.
	 */
	private static function rule_blocked( ?array $reason ): WP_REST_Response {
		$res = self::error( 422, 'rule_blocked', 'The order did not pass the store\'s verification rules.' );
		if ( null === $reason ) {
			return $res;
		}
		$data = $res->get_data();
		foreach ( array( 'reason_category', 'rule_code', 'reason', 'next_action' ) as $key ) {
			if ( isset( $reason[ $key ] ) && is_string( $reason[ $key ] ) ) {
				$data['error'][ $key ] = $reason[ $key ];
			}
		}
		foreach ( array( 'human_checkout', 'blocked_item', 'published_limit', 'limit_exceeded' ) as $key ) {
			if ( isset( $reason[ $key ] ) && is_array( $reason[ $key ] ) ) {
				$data['error'][ $key ] = $reason[ $key ];
			}
		}
		// Motivo derivado por el propio plugin (servidor sin `agent_reason`): se declara.
		if ( isset( $reason['source'] ) && 'plugin_fallback' === $reason['source'] ) {
			$data['error']['reason_source'] = 'plugin_fallback';
		}
		if ( isset( $data['error']['reason'] ) ) {
			$data['error']['public_reason'] = $data['error']['reason'];
		}
		return new WP_REST_Response( $data, 422 );
	}

	private static function from_wp_error( WP_Error $e ): WP_REST_Response {
		$data   = $e->get_error_data();
		$status = is_array( $data ) && isset( $data['status'] ) ? (int) $data['status'] : 422;
		$code   = $e->get_error_code();
		// Un error sin código propio jamás puede pasar por «bloqueado por reglas».
		$code = ( is_string( $code ) && '' !== $code && 'rule_blocked' !== $code ) ? $code : 'order_invalid';
		return self::error( $status, $code, $e->get_error_message() );
	}

	private function internal_error( string $where, \Throwable $e ): WP_REST_Response {
		// Sólo la clase del error: el mensaje podría llevar datos de la petición.
		$this->log( 'error', sprintf( 'internal_error where=%s class=%s', $where, get_class( $e ) ) );
		return self::error( 500, 'internal_error', 'Internal error.' );
	}

	private function log( string $level, string $message ): void {
		if ( function_exists( 'wc_get_logger' ) ) {
			wc_get_logger()->log( $level, $message, array( 'source' => 'trusteed-agent-orders' ) );
		}
	}
}
