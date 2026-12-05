<?php
/**
 * Plugin settings page under WooCommerce admin menu.
 *
 * @package Trusteed
 * @since   1.0.0
 */

// Prevent direct access.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class Trusteed_Settings
 *
 * Registers the admin menu page, renders settings UI,
 * handles AJAX actions, and enqueues admin assets.
 *
 * @since 1.0.0
 */
class Trusteed_Settings {

	/**
	 * API client instance.
	 *
	 * @since 1.0.0
	 * @var Trusteed_Api_Client
	 */
	private $api_client;

	/**
	 * Settings page hook suffix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	private $page_hook = '';

	/**
	 * Settings group name.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	private const SETTINGS_GROUP = 'agenticmcp_settings';

	/**
	 * Settings page slug.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	private const PAGE_SLUG = 'agenticmcp-settings';

	/**
	 * Nonce action for settings form.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	private const NONCE_ACTION = 'agenticmcp_settings_nonce';

	/**
	 * Nonce action for test connection AJAX.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	private const TEST_NONCE_ACTION = 'agenticmcp_test_nonce';

	/**
	 * Nonce action for sync catalog AJAX.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	private const SYNC_NONCE_ACTION = 'agenticmcp_sync_nonce';

	/**
	 * Trusteed pricing page URL.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	private const PRICING_URL = 'https://trusteed.xyz/en/pricing';

	/**
	 * Nonce action for onboard AJAX.
	 *
	 * @since 1.2.0
	 * @var string
	 */
	private const ONBOARD_NONCE_ACTION = 'agenticmcp_onboard_nonce';

	/**
	 * Nonce action for disconnect AJAX.
	 *
	 * @since 1.2.0
	 * @var string
	 */
	private const DISCONNECT_NONCE_ACTION = 'agenticmcp_disconnect_nonce';

	/**
	 * Nonce action for the API-key connect AJAX.
	 *
	 * @since 2.0.0
	 * @var string
	 */
	private const CONNECT_KEY_NONCE_ACTION = 'agenticmcp_connect_key_nonce';

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param Trusteed_Api_Client|null $api_client Optional API client instance.
	 */
	public function __construct( $api_client = null ) {
		$this->api_client = $api_client instanceof Trusteed_Api_Client
			? $api_client
			: new Trusteed_Api_Client();

		add_action( 'admin_init', array( $this, 'register_settings' ) );
		add_action( 'wp_ajax_agenticmcp_test_connection', array( $this, 'ajax_test_connection' ) );
		add_action( 'wp_ajax_agenticmcp_onboard', array( $this, 'ajax_onboard' ) );
		add_action( 'wp_ajax_agenticmcp_connect_key', array( $this, 'ajax_connect_api_key' ) );
		add_action( 'wp_ajax_agenticmcp_disconnect', array( $this, 'ajax_disconnect' ) );
		// Gap 5 — surface the config-drift notice on every admin screen so the
		// merchant cannot miss repeated 4xx responses from /v1/rules/evaluate.
		add_action( 'admin_notices', array( $this, 'maybe_render_config_drift_notice' ) );
		// F5.S3 — surface fail-closed HMAC-missing condition so merchant can
		// reconnect the plugin instead of silently dropping enforcement events.
		add_action( 'admin_notices', array( $this, 'maybe_render_hmac_missing_notice' ) );
		// F6.PHP2 / M1 — surface the stub installation_id condition so a
		// post-upgrade store without re-onboard does not silently get
		// every enforcement call rejected.
		add_action( 'admin_notices', array( $this, 'maybe_render_enforcement_stub_notice' ) );
	}

	/**
	 * F6.PHP2 / M1 — render an admin notice when the plugin booted with
	 * the sentinel `STUB_INSTALLATION_ID`, which indicates the merchant
	 * upgraded the plugin without re-running onboarding. The notice is
	 * NOT user-dismissible: it is cleared only after a successful
	 * onboard (see ajax_onboard).
	 *
	 * @since 1.8.0
	 *
	 * @return void
	 */
	public function maybe_render_enforcement_stub_notice(): void {
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			return;
		}
		if ( ! class_exists( 'Trusteed_Plugin' ) ) {
			return;
		}
		if ( ! Trusteed_Options::get_option( 'enforcement_installation_stub_notice' ) ) {
			return;
		}
		// Sin conectar, el formulario de alta ya es la llamada a la acción: el aviso sólo aplica a una tienda conectada.
		if ( '' === (string) Trusteed_Options::get_option( 'merchant_id', '' ) ) {
			return;
		}
		?>
		<div class="notice notice-error">
			<p>
				<strong><?php esc_html_e( 'Trusteed — enforcement is not configured. Click Reconnect to enable agent verification.', 'trusteed-for-woocommerce' ); ?></strong>
			</p>
		</div>
		<?php
	}

	/**
	 * F5.S3 — render an admin notice when the agent-event webhook (or any
	 * other HMAC-signed outbound call) was aborted because the plugin's
	 * `enforcement_hmac_secret` is empty. Set by Trusteed_Agent_Event_Webhook
	 * (and sibling clients) as `update_option( NOTICE_OPTION_HMAC_MISSING, 1 )`.
	 *
	 * Dismissible — the option is cleared the next time the merchant visits
	 * the settings page or successfully reconnects.
	 *
	 * @since 1.7.0
	 *
	 * @return void
	 */
	public function maybe_render_hmac_missing_notice(): void {
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			return;
		}
		if ( ! class_exists( 'Trusteed_Agent_Event_Webhook' ) ) {
			return;
		}
		if ( ! Trusteed_Options::get_option( 'enforcement_hmac_missing_notice' ) ) {
			return;
		}
		?>
		<div class="notice notice-error is-dismissible">
			<p><strong><?php esc_html_e( 'Trusteed — incomplete integration', 'trusteed-for-woocommerce' ); ?></strong></p>
			<p>
				<?php
				esc_html_e(
					'Could not sign a backend call because the installation\'s HMAC secret is missing. Your Trusteed integration is not fully configured. Reconnect the plugin to restore agent-event sync.',
					'trusteed-for-woocommerce'
				);
				?>
			</p>
		</div>
		<?php
	}

	/**
	 * Gap 5 — render an admin notice when the enforcement API has been
	 * returning HTTP 4xx repeatedly (set via Trusteed_Enforcement_Api_Client).
	 *
	 * @since 1.6.0
	 *
	 * @return void
	 */
	public function maybe_render_config_drift_notice(): void {
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			return;
		}
		if ( ! get_transient( Trusteed_Enforcement_Api_Client::EVAL_4XX_NOTICE_TRANSIENT ) ) {
			return;
		}
		?>
		<div class="notice notice-warning is-dismissible">
			<p><strong><?php esc_html_e( 'Trusteed — possible misconfiguration', 'trusteed-for-woocommerce' ); ?></strong></p>
			<p>
				<?php
				esc_html_e(
					'The remote evaluator is frequently returning 4xx errors. This usually indicates incorrect credentials or identifiers. Check the following values on the Trusteed tab:',
					'trusteed-for-woocommerce'
				);
				?>
			</p>
			<ul style="list-style:disc;padding-left:20px;">
				<li><code>installationId</code></li>
				<li><code>merchantId</code></li>
				<li><code>hmac_secret</code></li>
			</ul>
		</div>
		<?php
	}

	/**
	 * Register the submenu page under WooCommerce.
	 *
	 * Hooked to admin_menu via class-plugin.php.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function register_menu() {
		$this->page_hook = add_submenu_page(
			'woocommerce',
			__( 'Trusteed', 'trusteed-for-woocommerce' ),
			__( 'Trusteed', 'trusteed-for-woocommerce' ),
			'manage_woocommerce',
			self::PAGE_SLUG,
			array( $this, 'render_settings_page' )
		);
	}

	/**
	 * Quita de la barra lateral de WooCommerce la entrada «Trusteed» antigua (P11, informe A1 2026-11-23).
	 *
	 * El menú superior «Trusteed» ya es la entrada; con esta había dos con el mismo nombre. La página sigue REGISTRADA
	 * (es el destino de «Conecta tu tienda» y se alcanza por URL) y se oculta solo en admin_head, no en admin_menu:
	 * wp-admin/admin.php resuelve el acceso a la página antes de admin_head, así que quitarla antes daría «no tienes
	 * permiso» (ver Trusteed_Admin_Router::hide_legacy_submenus()).
	 *
	 * @return void
	 */
	public function hide_menu_entry() {
		remove_submenu_page( 'woocommerce', self::PAGE_SLUG );
	}

	/**
	 * Register settings with the WordPress Settings API.
	 * Only called to keep backward compatibility with options that may
	 * already be stored. Onboarding now uses AJAX (ajax_onboard).
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function register_settings() {
		// Keep registration so existing stored options are not orphaned.
		register_setting(
			self::SETTINGS_GROUP,
			'agenticmcp_api_key',
			array(
				'type'              => 'string',
				'sanitize_callback' => 'sanitize_text_field',
				'default'           => '',
			)
		);
		register_setting(
			self::SETTINGS_GROUP,
			'trusteed_embed_wp_secret',
			array(
				'type'    => 'string',
				'default' => '',
			)
		);
	}

	/**
	 * Sanitize the embed WP secret on save.
	 *
	 * @since 1.1.0
	 *
	 * @param mixed $value Raw submitted value.
	 * @return string Sanitized secret or existing stored value.
	 */
	public function sanitize_embed_secret( $value ) {
		$sanitized = sanitize_text_field( (string) $value );

		if ( '' === $sanitized ) {
			return (string) Trusteed_Options::get_option( 'embed_wp_secret', '' );
		}

		return Trusteed_Crypto_Helper::encrypt( $sanitized );
	}

	/**
	 * Render the full settings page.
	 *
	 * Not-connected: shows email + password onboarding form.
	 * Connected: shows store status, actions, and disconnect button.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function render_settings_page() {
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			return;
		}

		$store_slug   = get_option( 'agenticmcp_store_slug', '' );
		$mcp_endpoint = Trusteed_Agent_Discovery::resolve_endpoint(
			(string) $store_slug,
			(string) get_option( 'agenticmcp_mcp_endpoint', '' ),
			(string) Trusteed_Options::get_option( 'api_base_url', TRUSTEED_API_BASE )
		);
		$tier         = get_option( 'agenticmcp_tier', 'FREE' );
		$last_sync    = get_option( 'agenticmcp_last_sync', '' );
		$is_connected = ! empty( $store_slug );
		?>
		<div class="wrap agenticmcp-settings">
			<h1><?php esc_html_e( 'Trusteed for WooCommerce', 'trusteed-for-woocommerce' ); ?></h1>

			<?php if ( ! $is_connected ) : ?>
			<!-- ── Formulario de conexión ──────────────────────────────────── -->
			<div class="agenticmcp-section" role="region" aria-label="<?php esc_attr_e( 'Connect store', 'trusteed-for-woocommerce' ); ?>">
				<h2><?php esc_html_e( 'Connect your store to Trusteed', 'trusteed-for-woocommerce' ); ?></h2>
				<p><?php esc_html_e( 'Enter your Trusteed email and password. If you don\'t have an account, we\'ll create one automatically.', 'trusteed-for-woocommerce' ); ?></p>

				<table class="form-table" role="presentation">
					<tbody>
						<tr>
							<th scope="row">
								<label for="amcp-onboard-email"><?php esc_html_e( 'Your email', 'trusteed-for-woocommerce' ); ?></label>
							</th>
							<td>
								<input
									type="email"
									id="amcp-onboard-email"
									class="regular-text"
									autocomplete="email"
									placeholder="<?php esc_attr_e( 'you@yourstore.com', 'trusteed-for-woocommerce' ); ?>"
								/>
							</td>
						</tr>
						<tr>
							<th scope="row">
								<label for="amcp-onboard-password"><?php esc_html_e( 'Password', 'trusteed-for-woocommerce' ); ?></label>
							</th>
							<td>
								<input
									type="password"
									id="amcp-onboard-password"
									class="regular-text"
									autocomplete="new-password"
									placeholder="<?php esc_attr_e( 'At least 10 characters, with upper and lower case letters, numbers and symbols', 'trusteed-for-woocommerce' ); ?>"
								/>
								<p class="description">
									<?php esc_html_e( 'If you already have a Trusteed account, use the same password.', 'trusteed-for-woocommerce' ); ?>
								</p>
							</td>
						</tr>
					</tbody>
				</table>

				<div class="agenticmcp-actions">
					<button
						type="button"
						id="amcp-onboard-btn"
						class="button button-primary"
					>
						<?php esc_html_e( 'Connect my store', 'trusteed-for-woocommerce' ); ?>
					</button>
					<span id="amcp-onboard-result" class="agenticmcp-result" aria-live="polite"></span>
				</div>
			</div>

			<!-- ── Alternativa: conectar con API key ────────────────────────── -->
			<div class="agenticmcp-section" role="region" aria-label="<?php esc_attr_e( 'Connect with API key', 'trusteed-for-woocommerce' ); ?>">
				<h2><?php esc_html_e( 'Prefer not to use a password?', 'trusteed-for-woocommerce' ); ?></h2>
				<p>
					<?php
					printf(
						/* translators: %s: link to the Trusteed dashboard. */
						esc_html__( 'Paste an API key from your %s and connect without entering your password in WordPress.', 'trusteed-for-woocommerce' ),
						'<a href="https://trusteed.xyz/en/developers" target="_blank" rel="noopener noreferrer">' . esc_html__( 'Trusteed dashboard', 'trusteed-for-woocommerce' ) . '</a>'
					);
					?>
				</p>

				<table class="form-table" role="presentation">
					<tbody>
						<tr>
							<th scope="row">
								<label for="amcp-connect-key"><?php esc_html_e( 'API key', 'trusteed-for-woocommerce' ); ?></label>
							</th>
							<td>
								<input
									type="password"
									id="amcp-connect-key"
									class="regular-text"
									autocomplete="off"
									spellcheck="false"
									placeholder="sk_live_..."
								/>
							</td>
						</tr>
					</tbody>
				</table>

				<div class="agenticmcp-actions">
					<button
						type="button"
						id="amcp-connect-key-btn"
						class="button button-secondary"
					>
						<?php esc_html_e( 'Connect with API key', 'trusteed-for-woocommerce' ); ?>
					</button>
					<span id="amcp-connect-key-result" class="agenticmcp-result" aria-live="polite"></span>
				</div>
			</div>

			<?php else : ?>
			<!-- ── Estado de conexión ──────────────────────────────────────── -->
			<div class="agenticmcp-section" role="region" aria-label="<?php esc_attr_e( 'Connection status', 'trusteed-for-woocommerce' ); ?>">
				<h2><?php esc_html_e( 'Connection status', 'trusteed-for-woocommerce' ); ?></h2>
				<table class="form-table" role="presentation">
					<tbody>
						<tr>
							<th scope="row"><?php esc_html_e( 'Status', 'trusteed-for-woocommerce' ); ?></th>
							<td>
								<span class="agenticmcp-badge agenticmcp-badge--success">
									✓ <?php esc_html_e( 'Connected', 'trusteed-for-woocommerce' ); ?>
								</span>
							</td>
						</tr>
						<tr>
							<th scope="row"><?php esc_html_e( 'Active plan', 'trusteed-for-woocommerce' ); ?></th>
							<td>
								<span class="agenticmcp-badge agenticmcp-badge--info">
									<?php echo esc_html( strtoupper( $tier ) ); ?>
								</span>
							</td>
						</tr>
						<tr>
							<th scope="row"><?php esc_html_e( 'MCP Endpoint', 'trusteed-for-woocommerce' ); ?></th>
							<td>
								<input
									type="url"
									class="large-text"
									value="<?php echo esc_url( $mcp_endpoint ); ?>"
									readonly
									aria-readonly="true"
								/>
							</td>
						</tr>
						<tr>
							<th scope="row"><?php esc_html_e( 'Last sync', 'trusteed-for-woocommerce' ); ?></th>
							<td>
								<?php if ( ! empty( $last_sync ) ) : ?>
									<time datetime="<?php echo esc_attr( $last_sync ); ?>">
										<?php echo esc_html( $last_sync ); ?>
									</time>
								<?php else : ?>
									<em><?php esc_html_e( 'Never', 'trusteed-for-woocommerce' ); ?></em>
								<?php endif; ?>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<!-- ── Acciones ───────────────────────────────────────────────── -->
			<div class="agenticmcp-section" role="region" aria-label="<?php esc_attr_e( 'Actions', 'trusteed-for-woocommerce' ); ?>">
				<h2><?php esc_html_e( 'Actions', 'trusteed-for-woocommerce' ); ?></h2>
				<div class="agenticmcp-actions">
					<button type="button" id="agenticmcp-test-connection" class="button button-secondary">
						<?php esc_html_e( 'Test connection', 'trusteed-for-woocommerce' ); ?>
					</button>
					<span id="agenticmcp-connection-result" class="agenticmcp-result" aria-live="polite"></span>
				</div>
				<div class="agenticmcp-actions">
					<button type="button" id="agenticmcp-sync-catalog" class="button button-secondary">
						<?php esc_html_e( 'Sync catalog now', 'trusteed-for-woocommerce' ); ?>
					</button>
					<span id="agenticmcp-sync-result" class="agenticmcp-result" aria-live="polite"></span>
				</div>
				<div class="agenticmcp-actions" style="margin-top:16px;border-top:1px solid #ddd;padding-top:16px;">
					<button type="button" id="amcp-disconnect-btn" class="button button-link-delete">
						<?php esc_html_e( 'Disconnect store', 'trusteed-for-woocommerce' ); ?>
					</button>
					<span id="amcp-disconnect-result" class="agenticmcp-result" aria-live="polite"></span>
				</div>
			</div>

			<?php $this->render_enforcement_section(); ?>
			<?php $this->render_returns_page_section(); ?>
			<?php $this->render_upgrade_cta( $tier ); ?>
			<?php endif; ?>
		</div>
		<?php
	}

	/**
	 * Render the spec-048 enforcement controls.
	 *
	 * Exposes the `trusteed_failure_mode` toggle: 'enforce' (fail-closed,
	 * INDETERMINATE → BLOCK) vs 'observe' (fail-open + telemetry only).
	 * Default is 'enforce'. Operators flip to 'observe' during canary
	 * burn-in, switch back once burn-in passes.
	 *
	 * @since 1.5.0
	 *
	 * @return void
	 */
	private function render_enforcement_section(): void {
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			return;
		}

		// Persist on POST (nonce-guarded, capability-guarded).
		if (
			isset( $_POST['trusteed_failure_mode_nonce'] ) // phpcs:ignore WordPress.Security.NonceVerification.Missing -- nonce checked with wp_verify_nonce() in this same block.
			&& wp_verify_nonce(
				sanitize_text_field( wp_unslash( $_POST['trusteed_failure_mode_nonce'] ) ), // phpcs:ignore WordPress.Security.NonceVerification.Missing -- nonce checked with wp_verify_nonce() in this same block.
				'trusteed_failure_mode_save'
			)
			&& isset( $_POST['trusteed_failure_mode'] )
		) {
			$submitted = sanitize_text_field( wp_unslash( $_POST['trusteed_failure_mode'] ) );
			$value     = 'observe' === $submitted ? 'observe' : 'enforce';
			$failure_mode_changed = $value !== (string) Trusteed_Options::get_option( 'failure_mode', 'enforce' );
			update_option( 'trusteed_failure_mode', $value );
			if ( isset( $_POST['trusteed_browser_agent_signature_mode'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- nonce checked with wp_verify_nonce() in this same block.
				update_option(
					'trusteed_browser_agent_signature_mode',
					Trusteed_Browser_Agent_Signature::normalize_mode( sanitize_text_field( wp_unslash( $_POST['trusteed_browser_agent_signature_mode'] ) ) ) // phpcs:ignore WordPress.Security.NonceVerification.Missing -- nonce checked with wp_verify_nonce() in this same block.
				);
			}
			update_option( 'trusteed_webmcp_checkout_tools', isset( $_POST['trusteed_webmcp_checkout_tools'] ) && 'on' === sanitize_text_field( wp_unslash( $_POST['trusteed_webmcp_checkout_tools'] ) ) ? 'on' : 'off' ); // phpcs:ignore WordPress.Security.NonceVerification.Missing -- nonce checked with wp_verify_nonce() in this same block.
			Trusteed_Agent_Orders_Endpoint::save_setting( $_POST ); // phpcs:ignore WordPress.Security.NonceVerification -- nonce y capacidad dentro.
			// Solo el modo de fallo se lee al arrancar el plugin; el de firmas aplica al instante.
			echo '<div class="notice notice-success is-dismissible"><p>'
				. ( $failure_mode_changed
					? esc_html__( 'Fallback mode updated. Reload the plugin (deactivate + activate) to apply.', 'trusteed-for-woocommerce' )
					: esc_html__( 'Settings saved.', 'trusteed-for-woocommerce' ) )
				. '</p></div>';
		}

		$this->save_returns_page();
		$current = (string) Trusteed_Options::get_option( 'failure_mode', 'enforce' );
		$current = 'observe' === $current ? 'observe' : 'enforce';
		$sig_mode = Trusteed_Browser_Agent_Signature::normalize_mode( (string) Trusteed_Options::get_option( 'browser_agent_signature_mode', Trusteed_Browser_Agent_Signature::DEFAULT_MODE ) );
		$webmcp_on = 'on' === Trusteed_Options::get_option( 'webmcp_checkout_tools', 'off' );
		$orders_on = 'yes' === get_option( Trusteed_Agent_Orders_Endpoint::OPTION_ENABLED, 'no' );
		?>
		<div class="agenticmcp-section" role="region" aria-label="<?php esc_attr_e( 'Enforcement', 'trusteed-for-woocommerce' ); ?>" style="margin-top:24px;">
			<h2><?php esc_html_e( 'Checkout protection', 'trusteed-for-woocommerce' ); ?></h2>
			<p><?php esc_html_e( 'Choose what happens to a checkout that needs a Trusteed check if Trusteed does not answer in time.', 'trusteed-for-woocommerce' ); ?></p>
			<form method="post" action="">
				<?php wp_nonce_field( 'trusteed_failure_mode_save', 'trusteed_failure_mode_nonce' ); ?>
				<table class="form-table" role="presentation">
					<tbody>
						<tr>
							<th scope="row"><?php esc_html_e( 'If Trusteed does not answer', 'trusteed-for-woocommerce' ); ?></th>
							<td>
								<label style="display:block;margin-bottom:8px;">
									<input type="radio" name="trusteed_failure_mode" value="enforce" <?php checked( $current, 'enforce' ); ?> />
									<strong><?php esc_html_e( 'Block (recommended)', 'trusteed-for-woocommerce' ); ?></strong> —
									<?php esc_html_e( 'an AI agent that cannot be checked does not get through. Shoppers are not blocked because of it.', 'trusteed-for-woocommerce' ); ?>
								</label>
								<label style="display:block;">
									<input type="radio" name="trusteed_failure_mode" value="observe" <?php checked( $current, 'observe' ); ?> />
									<strong><?php esc_html_e( 'Allow and record', 'trusteed-for-woocommerce' ); ?></strong> —
									<?php esc_html_e( 'the checkout usually goes through and the missed check is recorded; an agent whose identity cannot be verified is still stopped. Meant for a short trial period.', 'trusteed-for-woocommerce' ); ?>
								</label>
							</td>
						</tr>
						<tr>
							<th scope="row"><?php esc_html_e( 'Browser agents with a signature', 'trusteed-for-woocommerce' ); ?></th>
							<td>
								<select name="trusteed_browser_agent_signature_mode">
									<option value="observe" <?php selected( $sig_mode, 'observe' ); ?>><?php esc_html_e( 'Observe: check the signature and record it, change nothing', 'trusteed-for-woocommerce' ); ?></option>
									<option value="enforce" <?php selected( $sig_mode, 'enforce' ); ?>><?php esc_html_e( 'Enforce: treat a verified signature as an AI agent so agent rules apply', 'trusteed-for-woocommerce' ); ?></option>
									<option value="off" <?php selected( $sig_mode, 'off' ); ?>><?php esc_html_e( 'Off: do not check signatures', 'trusteed-for-woocommerce' ); ?></option>
								</select>
								<p class="description"><?php esc_html_e( 'An AI agent that buys by browsing your site looks like a person unless it signs its requests. If the check fails or is slow, the buyer is treated as a person. This setting applies immediately. Enforce takes effect once Trusteed enables full signature verification.', 'trusteed-for-woocommerce' ); ?></p>
							</td>
						</tr>
						<tr>
							<th scope="row"><?php esc_html_e( 'WebMCP checkout tools', 'trusteed-for-woocommerce' ); ?></th>
							<td>
								<select name="trusteed_webmcp_checkout_tools">
									<option value="off" <?php selected( $webmcp_on, false ); ?>><?php esc_html_e( 'Off: do not offer checkout tools to browser agents', 'trusteed-for-woocommerce' ); ?></option>
									<option value="on" <?php selected( $webmcp_on, true ); ?>><?php esc_html_e( 'On: browser agents can read and fill the checkout, and your agent rules apply to them', 'trusteed-for-woocommerce' ); ?></option>
								</select>
								<p class="description"><?php esc_html_e( 'Adds tools to the checkout page for AI agents that browse your site. They never place the order or charge: the buyer confirms. This setting applies immediately.', 'trusteed-for-woocommerce' ); ?></p>
							</td>
						</tr>
						<tr>
							<th scope="row"><?php esc_html_e( 'Agent orders', 'trusteed-for-woocommerce' ); ?></th>
							<td>
								<input type="hidden" name="trusteed_agent_orders_original" value="<?php echo $orders_on ? 'yes' : 'no'; ?>" />
								<select name="trusteed_agent_orders_enabled">
									<option value="no" <?php selected( $orders_on, false ); ?>><?php esc_html_e( 'Off: Trusteed cannot request shipping rates or create orders in your store for agents', 'trusteed-for-woocommerce' ); ?></option>
									<option value="yes" <?php selected( $orders_on, true ); ?>><?php esc_html_e( 'On: Trusteed can request shipping rates and create orders in your store for agents', 'trusteed-for-woocommerce' ); ?></option>
								</select>
								<p class="description"><?php esc_html_e( 'When on, your store opens three protected connections (/quote, /orders, /orders/{id}/paid) so Trusteed can request shipping rates and create orders for AI agents. Turn it on if you want to receive orders placed by AI agents. Any user who can manage the store can change it. It is off by default. When off, these three connections do not exist; agents can still buy through your normal checkout. This setting applies immediately.', 'trusteed-for-woocommerce' ); ?></p>
							</td>
						</tr>
					</tbody>
				</table>
				<p class="submit">
					<button type="submit" class="button button-primary"><?php esc_html_e( 'Save mode', 'trusteed-for-woocommerce' ); ?></button>
				</p>
			</form>
		</div>
		<?php
	}

	/**
	 * Guarda la página de devoluciones/desistimiento que elige el comercio.
	 * Solo páginas publicadas; 0 la quita. Nonce y capacidad comprobados.
	 *
	 * @return void
	 */
	private function save_returns_page(): void {
		if (
			! isset( $_POST['trusteed_returns_page_nonce'] ) // phpcs:ignore WordPress.Security.NonceVerification.Missing -- nonce checked with wp_verify_nonce() in this same block.
			|| ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['trusteed_returns_page_nonce'] ) ), 'trusteed_returns_page_save' ) // phpcs:ignore WordPress.Security.NonceVerification.Missing -- nonce checked with wp_verify_nonce() in this same block.
		) {
			return;
		}
		$id = isset( $_POST['trusteed_returns_page_id'] ) ? absint( wp_unslash( $_POST['trusteed_returns_page_id'] ) ) : 0; // phpcs:ignore WordPress.Security.NonceVerification.Missing -- nonce checked with wp_verify_nonce() in this same block.
		if ( $id > 0 && 'publish' !== get_post_status( $id ) ) {
			$id = 0;
		}
		update_option( Trusteed_Heartbeat::RETURNS_OPTION, $id );
		echo '<div class="notice notice-success is-dismissible"><p>' . esc_html__( 'Returns page saved.', 'trusteed-for-woocommerce' ) . '</p></div>';
	}

	/**
	 * Selector de la página de devoluciones y desistimiento.
	 *
	 * @return void
	 */
	private function render_returns_page_section(): void {
		$selected = (int) get_option( Trusteed_Heartbeat::RETURNS_OPTION, 0 );
		?>
		<div class="agenticmcp-section" role="region" aria-label="<?php esc_attr_e( 'Returns page', 'trusteed-for-woocommerce' ); ?>" style="margin-top:24px;">
			<h2><?php esc_html_e( 'Returns and withdrawal page', 'trusteed-for-woocommerce' ); ?></h2>
			<p><?php esc_html_e( 'Choose the published page where your store explains returns and the right of withdrawal. The plugin tells Trusteed its address, together with your terms page. If you choose none, nothing is sent.', 'trusteed-for-woocommerce' ); ?></p>
			<form method="post" action="">
				<?php wp_nonce_field( 'trusteed_returns_page_save', 'trusteed_returns_page_nonce' ); ?>
				<?php
				echo wp_kses(
					wp_dropdown_pages(
						array(
							'name'              => 'trusteed_returns_page_id',
							'selected'          => $selected,
							'show_option_none'  => esc_html__( '— None —', 'trusteed-for-woocommerce' ),
							'option_none_value' => '0',
							'echo'              => 0,
						)
					),
					array(
						'select' => array(
							'name'  => true,
							'id'    => true,
							'class' => true,
						),
						'option' => array(
							'value'    => true,
							'selected' => true,
							'class'    => true,
						),
					)
				);
				?>
				<p class="submit">
					<button type="submit" class="button button-primary"><?php esc_html_e( 'Save page', 'trusteed-for-woocommerce' ); ?></button>
				</p>
			</form>
		</div>
		<?php
	}

	/**
	 * Render the upgrade CTA banner when the store is on the FREE tier.
	 *
	 * @since 1.0.0
	 *
	 * @param string $tier Current subscription tier.
	 * @return void
	 */
	private function render_upgrade_cta( $tier ) {
		if ( 'FREE' !== strtoupper( $tier ) ) {
			return;
		}
		?>
		<div class="agenticmcp-upgrade-cta" role="complementary" aria-label="<?php esc_attr_e( 'Upgrade your plan', 'trusteed-for-woocommerce' ); ?>">
			<div class="agenticmcp-upgrade-cta__content">
				<h3><?php esc_html_e( 'Unlock More Features', 'trusteed-for-woocommerce' ); ?></h3>
				<p>
					<?php esc_html_e( 'Upgrade to a paid plan to get higher rate limits, advanced analytics, and priority support for your AI agent integrations.', 'trusteed-for-woocommerce' ); ?>
				</p>
				<a
					href="<?php echo esc_url( self::PRICING_URL ); ?>"
					class="button button-primary"
					target="_blank"
					rel="noopener noreferrer"
				>
					<?php esc_html_e( 'View Plans &amp; Pricing', 'trusteed-for-woocommerce' ); ?>
					<span class="screen-reader-text"><?php esc_html_e( '(opens in new tab)', 'trusteed-for-woocommerce' ); ?></span>
				</a>
			</div>
		</div>
		<?php
	}

	/**
	 * AJAX handler: One-shot onboarding from WC admin panel.
	 *
	 * Calls POST /api/v1/plugin/onboard, saves all credentials automatically.
	 * Paco never leaves WooCommerce.
	 *
	 * @since 1.2.0
	 *
	 * @return void
	 */
	public function ajax_onboard() {
		check_ajax_referer( self::ONBOARD_NONCE_ACTION );

		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_send_json_error( array( 'message' => __( 'Permission denied.', 'trusteed-for-woocommerce' ) ), 403 );
		}

		$email    = isset( $_POST['email'] ) ? sanitize_email( wp_unslash( $_POST['email'] ) ) : '';
		// Nonce (check_ajax_referer) and capability (manage_woocommerce) are verified above. A password must not be altered by sanitize_text_field().
		$password = isset( $_POST['password'] ) && is_string( $_POST['password'] ) ? wp_unslash( $_POST['password'] ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- password must not be altered.

		if ( empty( $email ) || empty( $password ) ) {
			wp_send_json_error( array( 'message' => __( 'Email and password are required.', 'trusteed-for-woocommerce' ) ) );
		}

		$site_url   = get_site_url();
		$wc_version = defined( 'WC_VERSION' ) ? WC_VERSION : '0.0.0';

		// P8 (informe A1): sin nombre, la tienda se creaba con su URL como nombre.
		$store_name = sanitize_text_field( (string) get_bloginfo( 'name' ) );

		$client = new Trusteed_Api_Client();
		$result = $client->onboard( $email, $password, $site_url, $wc_version, $store_name );

		if ( is_wp_error( $result ) ) {
			wp_send_json_error( array( 'message' => $result->get_error_message() ) );
		}

		// Guardar todo automáticamente — Paco no toca nada más.
		if ( ! empty( $result['api_key'] ) ) {
			Trusteed_Api_Client::store_api_key( $result['api_key'] );
		}
		if ( ! empty( $result['merchant_id'] ) ) {
			update_option( 'trusteed_merchant_id', sanitize_text_field( $result['merchant_id'] ) );
		}
		if ( ! empty( $result['embed_wp_secret'] ) ) {
			update_option( 'trusteed_embed_wp_secret', Trusteed_Crypto_Helper::encrypt( sanitize_text_field( $result['embed_wp_secret'] ) ) );
		}
		if ( ! empty( $result['store_slug'] ) ) {
			update_option( 'agenticmcp_store_slug', sanitize_text_field( $result['store_slug'] ) );
		}
		if ( ! empty( $result['mcp_endpoint'] ) ) {
			update_option( 'agenticmcp_mcp_endpoint', esc_url_raw( $result['mcp_endpoint'] ) );
		}
		if ( ! empty( $result['tier'] ) ) {
			update_option( 'agenticmcp_tier', sanitize_text_field( $result['tier'] ) );
		}
		// F1.T1 — enforcement HMAC + Woo webhook secrets. Backward-compat: if a
		// legacy backend omits these fields the plugin keeps its previous
		// (broken) fallback (`trusteed_enforcement_installation_id` UUID stub +
		// empty HMAC). New backends always populate them.
		if ( ! empty( $result['enforcement_installation_id'] ) ) {
			$new_install_id = sanitize_text_field( $result['enforcement_installation_id'] );
			update_option(
				'trusteed_enforcement_installation_id',
				$new_install_id
			);
			// F6.PHP2 / M1 — clear stub-id admin notice once a real
			// installation id is provisioned by the backend.
			if (
				class_exists( 'Trusteed_Plugin' )
				&& Trusteed_Plugin::STUB_INSTALLATION_ID !== $new_install_id
				&& '' !== $new_install_id
			) {
				Trusteed_Options::delete_option( 'enforcement_installation_stub_notice' );
			}
		}
		if ( ! empty( $result['enforcement_hmac_secret'] ) ) {
			update_option(
				'trusteed_enforcement_hmac_secret',
				Trusteed_Crypto_Helper::encrypt(
					sanitize_text_field( $result['enforcement_hmac_secret'] )
				)
			);
		}
		if ( ! empty( $result['woo_webhook_secret'] ) ) {
			update_option(
				'trusteed_woo_webhook_secret',
				Trusteed_Crypto_Helper::encrypt(
					sanitize_text_field( $result['woo_webhook_secret'] )
				)
			);
		}

		wp_send_json_success(
			array(
				'message'           => $result['already_connected']
					? __( 'Store reconnected successfully!', 'trusteed-for-woocommerce' )
					: __( 'Store connected successfully!', 'trusteed-for-woocommerce' ),
				'tier'              => strtoupper( sanitize_text_field( $result['tier'] ) ),
				'mcp_endpoint'      => esc_url_raw( $result['mcp_endpoint'] ),
				'already_connected' => $result['already_connected'],
			)
		);
	}

	/**
	 * AJAX handler: connect the store using a pasted Trusteed API key.
	 *
	 * Alternative to the email + password onboarding flow: the merchant copies
	 * an API key from the Trusteed dashboard and pastes it here, so no account
	 * password ever enters WordPress. The key is validated against
	 * POST /api/v1/plugin/register before it is persisted. This path provisions
	 * the core catalog + agent connection; the Trust Center embed secret and
	 * enforcement HMAC are only provisioned by the email onboarding flow.
	 *
	 * @since 2.0.0
	 *
	 * @return void Sends a JSON response and exits.
	 */
	public function ajax_connect_api_key() {
		check_ajax_referer( self::CONNECT_KEY_NONCE_ACTION );

		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_send_json_error( array( 'message' => __( 'Permission denied.', 'trusteed-for-woocommerce' ) ), 403 );
		}

		$api_key = isset( $_POST['api_key'] ) ? sanitize_text_field( wp_unslash( $_POST['api_key'] ) ) : '';

		if ( empty( $api_key ) ) {
			wp_send_json_error( array( 'message' => __( 'Enter your API key.', 'trusteed-for-woocommerce' ) ) );
		}

		$site_url   = get_site_url();
		$wc_version = defined( 'WC_VERSION' ) ? WC_VERSION : '0.0.0';

		$client = new Trusteed_Api_Client( $api_key );
		$result = $client->register_store( $site_url, $wc_version );

		if ( is_wp_error( $result ) ) {
			wp_send_json_error( array( 'message' => $result->get_error_message() ) );
		}

		// Key validated by the backend — persist it (encrypted at rest) and metadata.
		Trusteed_Api_Client::store_api_key( Trusteed_Api_Client::key_to_persist( $result, $api_key ) );
		if ( ! empty( $result['merchant_id'] ) ) {
			update_option( 'trusteed_merchant_id', sanitize_text_field( $result['merchant_id'] ) );
		}
		if ( ! empty( $result['store_slug'] ) ) {
			update_option( 'agenticmcp_store_slug', sanitize_text_field( $result['store_slug'] ) );
		}
		if ( ! empty( $result['mcp_endpoint'] ) ) {
			update_option( 'agenticmcp_mcp_endpoint', esc_url_raw( $result['mcp_endpoint'] ) );
		}
		if ( ! empty( $result['tier'] ) ) {
			update_option( 'agenticmcp_tier', sanitize_text_field( $result['tier'] ) );
		}

		wp_send_json_success(
			array(
				'message'      => __( 'Store connected with your API key!', 'trusteed-for-woocommerce' ),
				'tier'         => strtoupper( sanitize_text_field( $result['tier'] ) ),
				'mcp_endpoint' => esc_url_raw( $result['mcp_endpoint'] ),
			)
		);
	}

	/**
	 * AJAX handler: Disconnect the store (clear all stored credentials).
	 *
	 * @since 1.2.0
	 *
	 * @return void
	 */
	public function ajax_disconnect() {
		check_ajax_referer( self::DISCONNECT_NONCE_ACTION );

		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_send_json_error( array( 'message' => __( 'Permission denied.', 'trusteed-for-woocommerce' ) ), 403 );
		}

		// F3.T7 Gap #8 — Best-effort remote revoke BEFORE deleting local
		// credentials. If the backend is unreachable we still proceed with
		// the local wipe so the merchant can always recover the WP side.
		//
		// 2026-09-05: esto llamaba SÓLO a `/plugin/disconnect` y descartaba la
		// respuesta. Con la confirmación activa en el servidor (su valor por
		// defecto) esa ruta contesta `202 pending` y **no da de baja nada**:
		// el comercio perdía sus credenciales aquí y seguía publicado en el
		// registro público, en el directorio y con su endpoint MCP anunciado.
		// `Trusteed_Disconnect` completa las dos fases.
		$api_key = Trusteed_Api_Client::get_stored_api_key();
		if ( ! empty( $api_key ) ) {
			$client = new Trusteed_Api_Client();
			$result = Trusteed_Disconnect::run(
				static function ( $endpoint, $body ) use ( $client ) {
					$response = $client->post( $endpoint, $body );
					return is_wp_error( $response ) ? null : $response;
				}
			);
			if ( ! $result['ok'] ) {
				Trusteed_Logger::error(
					'[amcp.disconnect] remote revoke incomplete: phase=' . $result['phase']
					. ' status=' . $result['status']
				);
				// Continue — do not block local disconnect on backend failure.
			}
		}

		delete_option( 'agenticmcp_api_key' );
		Trusteed_Options::delete_option( 'merchant_id' );
		Trusteed_Options::delete_option( 'embed_wp_secret' );
		delete_option( 'agenticmcp_store_slug' );
		delete_option( 'agenticmcp_mcp_endpoint' );
		delete_option( 'agenticmcp_tier' );
		delete_option( 'agenticmcp_last_sync' );
		// F1.T1 — clear enforcement + webhook secrets on disconnect.
		Trusteed_Options::delete_option( 'enforcement_installation_id' );
		Trusteed_Options::delete_option( 'enforcement_hmac_secret' );
		Trusteed_Options::delete_option( 'woo_webhook_secret' );

		wp_send_json_success( array( 'message' => __( 'Store disconnected.', 'trusteed-for-woocommerce' ) ) );
	}

	/**
	 * AJAX handler: Test connection to the Trusteed API.
	 *
	 * Verifies the nonce, calls test_connection() on the API client,
	 * and returns a JSON response.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function ajax_test_connection() {
		check_ajax_referer( self::TEST_NONCE_ACTION );

		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_send_json_error(
				array( 'message' => __( 'Permission denied.', 'trusteed-for-woocommerce' ) ),
				403
			);
		}

		$result = $this->api_client->test_connection();

		if ( is_wp_error( $result ) ) {
			$data       = $result->get_error_data();
			$latency_ms = is_array( $data ) && isset( $data['latency_ms'] )
				? (float) $data['latency_ms']
				: 0;

			wp_send_json_error(
				array(
					'message'    => $result->get_error_message(),
					'latency_ms' => $latency_ms,
				)
			);
		}

		wp_send_json_success(
			array(
				'connected'  => true,
				'latency_ms' => (float) $result['latency_ms'],
			)
		);
	}

	/**
	 * Enqueue admin scripts and styles for the settings page.
	 *
	 * Only loads assets when on the Trusteed settings page.
	 * Hooked to admin_enqueue_scripts via class-plugin.php.
	 *
	 * @since 1.0.0
	 *
	 * @param string $hook The current admin page hook suffix.
	 * @return void
	 */
	public function enqueue_assets( $hook ) {
		if ( 'woocommerce_page_' . self::PAGE_SLUG !== $hook ) {
			return;
		}

		wp_enqueue_style(
			'agenticmcp-settings',
			TRUSTEED_PLUGIN_URL . 'assets/css/settings.css',
			array(),
			TRUSTEED_VERSION
		);

		wp_enqueue_script(
			'agenticmcp-settings',
			TRUSTEED_PLUGIN_URL . 'assets/js/settings.js',
			array( 'jquery' ),
			TRUSTEED_VERSION,
			true
		);

		wp_localize_script(
			'agenticmcp-settings',
			'agenticmcp_settings',
			array(
				'ajax_url'         => admin_url( 'admin-ajax.php' ),
				'test_nonce'       => wp_create_nonce( self::TEST_NONCE_ACTION ),
				'sync_nonce'       => wp_create_nonce( self::SYNC_NONCE_ACTION ),
				'onboard_nonce'    => wp_create_nonce( self::ONBOARD_NONCE_ACTION ),
				'connect_key_nonce' => wp_create_nonce( self::CONNECT_KEY_NONCE_ACTION ),
				'disconnect_nonce' => wp_create_nonce( self::DISCONNECT_NONCE_ACTION ),
				'i18n'             => array(
					'testing'            => __( 'Testing...', 'trusteed-for-woocommerce' ),
					'test_btn'           => __( 'Test connection', 'trusteed-for-woocommerce' ),
					'syncing'            => __( 'Syncing...', 'trusteed-for-woocommerce' ),
					'sync_btn'           => __( 'Sync catalog now', 'trusteed-for-woocommerce' ),
					'connecting'         => __( 'Connecting...', 'trusteed-for-woocommerce' ),
					'connect_btn'        => __( 'Connect my store', 'trusteed-for-woocommerce' ),
					'disconnecting'      => __( 'Disconnecting...', 'trusteed-for-woocommerce' ),
					'disconnect_confirm' => __( 'Are you sure you want to disconnect your store?', 'trusteed-for-woocommerce' ),
					'request_failed'     => __( 'Request error', 'trusteed-for-woocommerce' ),
					'connected'          => __( 'Connected', 'trusteed-for-woocommerce' ),
					'failed'             => __( 'Error', 'trusteed-for-woocommerce' ),
				),
			)
		);
	}
}
