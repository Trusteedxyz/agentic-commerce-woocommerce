<?php
/**
 * Main plugin class — singleton entry point.
 *
 * @package Trusteed
 */

// Prevent direct access.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class Trusteed_Plugin
 *
 * Bootstraps the plugin: loads dependencies, registers hooks,
 * and provides activation/deactivation handlers.
 */
class Trusteed_Plugin {

	/**
	 * Singleton instance.
	 *
	 * @var Trusteed_Plugin|null
	 */
	private static $instance = null;

	/**
	 * API client instance.
	 *
	 * @var Trusteed_Api_Client|null
	 */
	private $api_client = null;

	/**
	 * Catalog sync instance.
	 *
	 * @var Trusteed_Catalog_Sync|null
	 */
	private $catalog_sync = null;

	/**
	 * Cart bridge instance.
	 *
	 * @var Trusteed_Cart_Bridge|null
	 */
	private $cart_bridge = null;

	/**
	 * Settings instance.
	 *
	 * @var Trusteed_Settings|null
	 */
	private $settings = null;

	/**
	 * Billing webhooks instance.
	 *
	 * @var Trusteed_Billing_Webhooks|null
	 */
	private $billing_webhooks = null;

	/**
	 * Checkout enforcer instance.
	 *
	 * @var Trusteed_Checkout_Enforcer|null
	 */
	private $checkout_enforcer = null;

	/**
	 * Agent event webhook instance (R023 refund/cancel emitter).
	 *
	 * @var Trusteed_Agent_Event_Webhook|null
	 */
	private $agent_event_webhook = null;

	/**
	 * Multi-item add-to-cart handler (Gap 2 — consumes `agenticmcp_multi_add=1`).
	 *
	 * @var Trusteed_Multi_Add_Handler|null
	 */
	private $multi_add_handler = null;

	/**
	 * Allowed values for the `trusteed_failure_mode` option.
	 *
	 * @var string[]
	 */
	private const ALLOWED_FAILURE_MODES = array( 'enforce', 'observe' );

	/**
	 * F6.PHP2 / M1 — sentinel UUID used as fallback when no real
	 * `trusteed_enforcement_installation_id` has been provisioned by the
	 * backend onboarding flow. Backend fail-closes any request signed
	 * with this stub; the admin notice asks the merchant to reconnect.
	 *
	 * @var string
	 */
	public const STUB_INSTALLATION_ID = '00000000-0000-0000-0000-000000000001';

	/**
	 * F6.PHP2 / M1 — option key flag flipped to `1` when the plugin
	 * boots with the stub installation id (i.e. upgrade without
	 * re-onboard). Cleared on successful onboard. Surfaced via an
	 * admin notice rendered from class-settings.php.
	 *
	 * @var string
	 */
	public const NOTICE_OPTION_INSTALLATION_STUB = 'trusteed_enforcement_installation_stub_notice';

	/**
	 * Get the singleton instance.
	 *
	 * @return Trusteed_Plugin
	 */
	public static function get_instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Private constructor — use get_instance().
	 */
	private function __construct() {
		$this->init();
	}

	/**
	 * Initialize the plugin.
	 *
	 * @return void
	 */
	private function init() {
		$this->load_dependencies();
		$this->define_hooks();
	}

	/**
	 * Load all required class files.
	 *
	 * @return void
	 */
	private function load_dependencies() {
		// S039-SEC-004: crypto helper must be loaded before settings and token broker
		// so Trusteed_Crypto_Helper is available when secrets are read or written.
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-trusteed-options.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-crypto-helper.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-api-client.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-domain-challenge.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-agent-discovery.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-well-known-mirror.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-disconnect.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-catalog-sync.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-cart-bridge.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-settings.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-billing-webhooks.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-enforcement-api-client.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-token-verifier.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-snapshot-client-woo.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-offline-safety-valve-evaluator.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-cart-signals.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-classic-meta-persister.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-enforcement-failure-policy.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-agent-identity.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-browser-agent-signature.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-checkout-enforcer.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-r043-hitl-gate.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-agent-event-webhook.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-capabilities-reporter.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-heartbeat.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-multi-add-handler.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-agent-request-auth.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-agent-gateway.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-agent-orders-endpoint.php';

		$this->api_client       = new Trusteed_Api_Client();
		$this->catalog_sync     = new Trusteed_Catalog_Sync( $this->api_client );
		$this->cart_bridge      = new Trusteed_Cart_Bridge();
		$this->settings         = new Trusteed_Settings();
		$this->billing_webhooks = new Trusteed_Billing_Webhooks();

		// Checkout enforcement (Spec-048 WooCommerce integration).
		// Single source of truth: default to TRUSTEED_API_BASE constant (defined in
		// trusteed-for-woocommerce.php, overridable via wp-config.php). Avoids divergent
		// hardcoded defaults across plugin components.
		$api_base_url    = (string) Trusteed_Options::get_option( 'api_base_url', TRUSTEED_API_BASE );
		$merchant_id     = (string) Trusteed_Options::get_option( 'merchant_id', '' );
		$installation_id = (string) Trusteed_Options::get_option( 'enforcement_installation_id', self::STUB_INSTALLATION_ID );
		$raw_hmac_secret = (string) Trusteed_Options::get_option( 'enforcement_hmac_secret', '' );

		// F6.PHP2 / M1 — detect stub / empty installation id and flag the
		// admin notice so the merchant sees an actionable error instead of
		// silent backend rejections. Cleared after a successful onboard
		// (see Trusteed_Settings::ajax_onboard).
		if ( '' === $installation_id || self::STUB_INSTALLATION_ID === $installation_id ) {
			update_option( self::NOTICE_OPTION_INSTALLATION_STUB, 1, false );
		} else {
			// Cheap self-heal: clear stale notice if a real id is in place.
			if ( Trusteed_Options::get_option( 'enforcement_installation_stub_notice' ) ) {
				Trusteed_Options::delete_option( 'enforcement_installation_stub_notice' );
			}
		}
		$hmac_secret     = Trusteed_Crypto_Helper::decrypt( $raw_hmac_secret );

		$enforcement_client = new Trusteed_Enforcement_Api_Client( $api_base_url, $installation_id, $hmac_secret );
		$snapshot_client    = new Trusteed_Snapshot_Client_Woo( $api_base_url, $installation_id, $hmac_secret );

		// Failure-mode policy (spec-048 Gap 5/6). Default 'enforce' fail-closed.
		// Operators can switch to 'observe' via trusteed_failure_mode option during canary.
		// Gap 4 — defensive normalization with explicit log when value drifts
		// (typo in wp-cli, manual DB edit, plugin downgrade).
		$failure_mode = self::normalize_failure_mode( (string) Trusteed_Options::get_option( 'failure_mode', 'enforce' ) );

		// R023 refund/cancel + enforcement_indeterminate emitter — wires WC
		// order events + checkout-enforcer fail-open telemetry to backend.
		$this->agent_event_webhook = new Trusteed_Agent_Event_Webhook(
			$api_base_url,
			$installation_id,
			$hmac_secret,
			$merchant_id
		);

		$this->checkout_enforcer = new Trusteed_Checkout_Enforcer(
			$enforcement_client,
			$merchant_id,
			$installation_id,
			$snapshot_client,
			$failure_mode,
			$this->agent_event_webhook,
			new Trusteed_Browser_Agent_Signature(
				$api_base_url,
				$merchant_id,
				static fn(): string => Trusteed_Crypto_Helper::decrypt( (string) Trusteed_Options::get_option( 'embed_wp_secret', '' ) ),
				(string) Trusteed_Options::get_option( 'browser_agent_signature_mode', Trusteed_Browser_Agent_Signature::DEFAULT_MODE ),
				home_url()
			)
		);

		// 2.4.0 — pedidos que Trusteed crea y cobra fuera de WooCommerce. La pasarela
		// `trusteed_agent` sólo etiqueta (nunca disponible en el front); los endpoints
		// `trusteed/v1/{quote,orders,orders/{id}/paid}` no se registran salvo con la
		// opción `trusteed_agent_orders_enabled = yes` (por defecto `no`).
		Trusteed_Agent_Gateway_Registrar::register();
		Trusteed_Agent_Orders_Endpoint::boot( $this->checkout_enforcer );

		// Gap 2 — handle multi-item agent carts emitted with
		// `?agenticmcp_multi_add=1&items[N][...]`. Native WC ignores `items[]`.
		$this->multi_add_handler = new Trusteed_Multi_Add_Handler();

		// Token broker REST endpoint: must be registered outside is_admin() because
		// REST API requests (/wp-json/*) are processed without WP_ADMIN defined,
		// so is_admin() returns false and the route would never be registered.
		require_once TRUSTEED_PLUGIN_DIR . 'includes/admin/class-token-broker.php';
		$api_base = (string) Trusteed_Options::get_option( 'api_base_url', TRUSTEED_API_BASE );
		$token_broker = new Trusteed_Token_Broker( $api_base, TRUSTEED_VERSION );
		$token_broker->init();

		// Sincronización de la cuenta Stripe de WooCommerce (opt-in desde el panel).
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-stripe-sync.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/admin/class-stripe-sync-routes.php';
		( new Trusteed_Stripe_Sync_Routes( $token_broker, $api_base ) )->init();

		// Sincronización de la cuenta PayPal de WooCommerce PayPal Payments (opt-in desde el panel).
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-paypal-sync.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/admin/class-paypal-sync-routes.php';
		( new Trusteed_PayPal_Sync_Routes( $token_broker, $api_base ) )->init();

		// Admin embed shell — spec 039 F3 (T039-310..T039-313).
		if ( is_admin() ) {
			require_once TRUSTEED_PLUGIN_DIR . 'includes/admin/class-admin-router.php';
			require_once TRUSTEED_PLUGIN_DIR . 'includes/admin/class-admin-spa-loader.php';

			$plugin_url  = TRUSTEED_PLUGIN_URL;
			$plugin_path = TRUSTEED_PLUGIN_DIR;

			( new Trusteed_Admin_Router( $plugin_url, $plugin_path ) )->init();
			( new Trusteed_Admin_Spa_Loader( $plugin_url, $plugin_path ) )->init();
		}
	}

	/**
	 * Register all WordPress and WooCommerce hooks.
	 *
	 * @return void
	 */
	private function define_hooks() {
		// Admin menu for plugin settings.
		add_action( 'admin_menu', array( $this->settings, 'register_menu' ) );
		add_action( 'admin_head', array( $this->settings, 'hide_menu_entry' ) );

		// Token del reto de dominio al reconectar (`/.well-known/amcp-verify.txt`).
		Trusteed_Domain_Challenge::register();

		// 2.5.3 — `/llms.txt` y `<link>` que dicen dónde comprar como agente.
		( new Trusteed_Agent_Discovery() )->init();

		// 2.5.19 — documentos `/.well-known/` de la tienda en su propio dominio.
		( new Trusteed_Well_Known_Mirror() )->init();

		// REST API endpoints for cart bridge and billing webhooks.
		add_action( 'rest_api_init', array( $this->cart_bridge, 'register_routes' ) );
		add_action( 'rest_api_init', array( $this->billing_webhooks, 'register_routes' ) );

		// WebMCP checkout tools (off by default): route only exists when enabled.
		if ( 'on' === Trusteed_Options::get_option( 'webmcp_checkout_tools', 'off' ) ) {
			require_once TRUSTEED_PLUGIN_DIR . 'includes/class-webmcp-checkout.php';
			$webmcp_checkout = new Trusteed_Webmcp_Checkout();
			add_action( 'rest_api_init', array( $webmcp_checkout, 'register_routes' ) );
			add_action( 'wp_enqueue_scripts', array( $webmcp_checkout, 'enqueue' ) );
		}

		// Sync products on save/update/delete/stock change.
		// CAB-001: hooks that fire after WooCommerce persists the data; the HTTP
		// call runs in an async worker, never in the request that triggered it.
		add_action( 'woocommerce_new_product', array( $this->catalog_sync, 'on_product_changed' ), 10, 1 );
		add_action( 'woocommerce_update_product', array( $this->catalog_sync, 'on_product_changed' ), 10, 1 );
		add_action( 'woocommerce_product_set_stock', array( $this->catalog_sync, 'on_stock_change' ), 10, 1 );
		add_action( 'woocommerce_variation_set_stock', array( $this->catalog_sync, 'on_variation_stock_change' ), 10, 1 );
		add_action( Trusteed_Catalog_Sync::SYNC_HOOK, array( $this->catalog_sync, 'sync_product' ), 10, 1 );
		add_action( 'woocommerce_delete_product', array( $this->catalog_sync, 'on_product_delete' ), 10, 1 );
		add_action( 'woocommerce_trash_product', array( $this->catalog_sync, 'on_product_delete' ), 10, 1 );

		// 2.5.19 — sync completo que encola el latido cuando el catálogo envejece.
		add_action( Trusteed_Heartbeat::FULL_SYNC_HOOK, array( $this->catalog_sync, 'sync_full_catalog_step' ) );

		// AJAX handler for manual catalog sync from settings page.
		add_action( 'wp_ajax_agenticmcp_sync_catalog', array( $this->catalog_sync, 'ajax_sync_catalog' ) );

		// Enqueue admin assets on plugin settings page.
		add_action( 'admin_enqueue_scripts', array( $this->settings, 'enqueue_assets' ) );

		// Load text domain for translations.
		add_action( 'init', array( $this, 'load_textdomain' ) );

		// Checkout enforcement for agent-initiated orders.
		$this->checkout_enforcer->init();

		// R043 HITL gate — stamps agentic orders flagged for human review as
		// `wc-pending` (payment not captured) instead of losing them to a hard
		// block. The checkout enforcer parks the freeze payload in the WC session
		// on a HITL decision; this hook consumes it at order-processed time.
		if ( class_exists( 'Trusteed_R043_Hitl_Gate' ) ) {
			Trusteed_R043_Hitl_Gate::register();
		}

		// R023 refund/cancel webhook — propagates events to backend for R023 evaluation.
		$this->agent_event_webhook->init();

		// Spec-048 4.9 (C7/C8) — report which cart signals this install provides.
		Trusteed_Capabilities_Reporter::register();

		// C14 — hourly heartbeat so the API knows the plugin is alive.
		Trusteed_Heartbeat::register();

		// Gap 2 — register the multi-add URL handler.
		if ( null !== $this->multi_add_handler ) {
			$this->multi_add_handler->init();
		}
	}

	/**
	 * Gap 4 — coerce the raw `trusteed_failure_mode` option to a whitelisted value
	 * and emit a structured log line when drift is detected so ops can spot
	 * misconfiguration before the silent fallback hides it.
	 *
	 * @param string $raw Raw option value (untrusted).
	 * @return string One of 'enforce' | 'observe'. Falls back to 'enforce'.
	 */
	private static function normalize_failure_mode( string $raw ): string {
		$normalized = strtolower( trim( $raw ) );

		if ( in_array( $normalized, self::ALLOWED_FAILURE_MODES, true ) ) {
			return $normalized;
		}

		Trusteed_Logger::error(
			sprintf(
				'[amcp.config_drift] trusteed_failure_mode has invalid value %s — falling back to enforce',
				wp_json_encode( $raw )
			)
		);

		return 'enforce';
	}

	/**
	 * Load the plugin text domain for translations.
	 *
	 * @return void
	 */
	public function load_textdomain() {
		load_plugin_textdomain(
			'trusteed-for-woocommerce',
			false,
			dirname( plugin_basename( TRUSTEED_PLUGIN_DIR . 'trusteed-for-woocommerce.php' ) ) . '/languages'
		);
	}

	/**
	 * Plugin activation handler.
	 *
	 * @return void
	 */
	public static function activate() {
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-trusteed-options.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-crypto-helper.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-api-client.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-capabilities-reporter.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-heartbeat.php';
		Trusteed_Heartbeat::ensure_scheduled();
		Trusteed_Capabilities_Reporter::ensure_daily_scheduled();
		Trusteed_Capabilities_Reporter::schedule_deferred();
	}

	/**
	 * Plugin deactivation handler.
	 *
	 * @return void
	 */
	public static function deactivate() {
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-capabilities-reporter.php';
		require_once TRUSTEED_PLUGIN_DIR . 'includes/class-heartbeat.php';
		Trusteed_Heartbeat::unschedule();
		Trusteed_Capabilities_Reporter::unschedule();
	}
}
