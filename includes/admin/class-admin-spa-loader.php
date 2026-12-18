<?php
/**
 * Admin SPA asset loader — enqueues the Vite-built React bundle from manifest.
 *
 * @package Trusteed
 * @since   1.1.0
 */

// Prevent direct access.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class Trusteed_Admin_Spa_Loader
 *
 * Reads the Vite manifest at assets/admin-spa/.vite/manifest.json and
 * enqueues the compiled JS + CSS on any Trusteed admin page.
 *
 * Security: wp_localize_script only passes public, non-sensitive data.
 * Tokens are NEVER included here (constraint C-003).
 *
 * @since 1.1.0
 */
class Trusteed_Admin_Spa_Loader {

	/**
	 * Path to the Vite manifest relative to assets/.
	 *
	 * @since 1.1.0
	 * @var string
	 */
	private const MANIFEST_RELATIVE = 'admin-spa/.vite/manifest.json';

	/**
	 * Same manifest as shipped in the release zip (no hidden directory).
	 *
	 * @since 2.5.14
	 * @var string
	 */
	private const MANIFEST_RELEASE = 'admin-spa/manifest.json';

	/**
	 * Vite entry point key expected in the manifest.
	 *
	 * @since 1.1.0
	 * @var string
	 */
	private const VITE_ENTRY = 'src/main.tsx';

	/**
	 * Handle prefix used for wp_enqueue_script / wp_enqueue_style.
	 *
	 * @since 1.1.0
	 * @var string
	 */
	private const HANDLE_PREFIX = 'amcp-admin-spa';

	/**
	 * Base URL of the plugin root (trailing slash).
	 *
	 * @since 1.1.0
	 * @var string
	 */
	private string $plugin_url;

	/**
	 * Filesystem path to the plugin root (trailing slash).
	 *
	 * @since 1.1.0
	 * @var string
	 */
	private string $plugin_path;

	/**
	 * Constructor.
	 *
	 * @since 1.1.0
	 *
	 * @param string $plugin_url  Base URL of the plugin root (with trailing slash).
	 * @param string $plugin_path Filesystem path to the plugin root (with trailing slash).
	 */
	public function __construct( string $plugin_url, string $plugin_path ) {
		$this->plugin_url  = $plugin_url;
		$this->plugin_path = $plugin_path;
	}

	/**
	 * Wire up WordPress hooks.
	 *
	 * @since 1.1.0
	 *
	 * @return void
	 */
	public function init(): void {
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue' ), 10, 1 );
	}

	/**
	 * Cache-busting version for a bundle file: its mtime, so it changes on every update.
	 *
	 * @param string $path Absolute path of the file.
	 * @return string
	 */
	private function asset_version( string $path ): string {
		$mtime = is_file( $path ) ? filemtime( $path ) : false;
		return false === $mtime ? '0' : (string) $mtime;
	}

	/**
	 * Conditionally enqueue the SPA bundle on Trusteed admin pages.
	 *
	 * Hooked to admin_enqueue_scripts.
	 *
	 * @since 1.1.0
	 *
	 * @param string $hook Current admin page hook suffix.
	 * @return void
	 */
	public function enqueue( string $hook ): void {
		// Only run on Trusteed pages (slugs contain 'amcp-').
		if ( false === strpos( $hook, 'amcp-' ) ) {
			return;
		}

		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			return;
		}

		// The release zip ships the manifest without the hidden .vite/ directory.
		$manifest_file = $this->plugin_path . 'assets/' . self::MANIFEST_RELATIVE;
		if ( ! file_exists( $manifest_file ) ) {
			$manifest_file = $this->plugin_path . 'assets/' . self::MANIFEST_RELEASE;
		}

		if ( ! file_exists( $manifest_file ) ) {
			$this->maybe_show_build_notice();
			return;
		}

		$raw      = file_get_contents( $manifest_file ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
		$manifest = json_decode( $raw, true );

		if ( ! is_array( $manifest ) ) {
			$this->maybe_show_build_notice();
			return;
		}

		$entry = $manifest[ self::VITE_ENTRY ] ?? null;

		if ( ! is_array( $entry ) || empty( $entry['file'] ) ) {
			return;
		}

		$base_url   = $this->plugin_url . 'assets/admin-spa/';
		$script_url = $base_url . $entry['file'];

		$asset_dir = $this->plugin_path . 'assets/admin-spa/';

		// El bundle tiene nombre estable: sin versión el navegador sigue con el JS viejo tras actualizar.
		wp_enqueue_script( self::HANDLE_PREFIX, $script_url, array( 'react', 'react-dom', 'react-jsx-runtime', 'wp-i18n' ), $this->asset_version( $asset_dir . $entry['file'] ), true );

		// Enqueue all CSS chunks referenced in the manifest entry.
		foreach ( $entry['css'] ?? array() as $css_file ) {
			$css_handle = self::HANDLE_PREFIX . '-' . md5( $css_file );
			$css_url    = $base_url . $css_file;
			wp_enqueue_style( $css_handle, $css_url, array(), $this->asset_version( $asset_dir . $css_file ) );
		}

		// Pass only public, non-sensitive config to the SPA (constraint C-003).
		// NEVER include tokens, secrets, or credentials here.
		$spa_api_base = self::resolve_spa_api_base(
			(string) Trusteed_Options::get_option( 'api_base_url', TRUSTEED_API_BASE ),
			(string) TRUSTEED_API_BASE
		);

		wp_localize_script(
			self::HANDLE_PREFIX,
			'__AMCP_CONFIG__',
			array(
				'restRoot' => esc_url_raw( rest_url() ),
				'nonce'    => wp_create_nonce( 'wp_rest' ),
				'apiBase'  => esc_url_raw( $spa_api_base ),
				'locale'   => get_locale(),
			)
		);
	}

	/**
	 * URL base de la API que se entrega al SPA (`__AMCP_CONFIG__.apiBase`).
	 *
	 * P6 (A1, 2026-11-23): el SPA da prioridad a ESTE valor sobre la constante grabada al compilar, así que aquí se
	 * decide a qué servidor hablará el navegador. Solo pasa una base que la lista de hosts permitidos del plugin
	 * acepta (https y host de Trusteed; en desarrollo con WP_DEBUG, loopback/red privada); cualquier otra cosa —un
	 * `api_base_url` manipulado— se sustituye por la base por defecto.
	 *
	 * En desarrollo, una IP de puente de Docker (172.x) o `host.docker.internal` no se alcanza desde el navegador del
	 * usuario: se reescribe solo el host a `localhost` (el broker de tokens sigue usando el original, de WP a la API).
	 *
	 * @since 2.5.12
	 *
	 * @param string $stored  Valor guardado de `api_base_url` (o el por defecto).
	 * @param string $default Base por defecto (`TRUSTEED_API_BASE`).
	 *
	 * @return string URL sin barra final, siempre permitida.
	 */
	public static function resolve_spa_api_base( string $stored, string $default ): string {
		if ( ! class_exists( 'Trusteed_Token_Broker' ) ) {
			require_once __DIR__ . '/class-token-broker.php';
		}

		$api_base = untrailingslashit( $stored );

		if ( ! Trusteed_Token_Broker::is_allowed_api_url( $api_base ) ) {
			return untrailingslashit( $default );
		}

		$parsed_host = (string) wp_parse_url( $api_base, PHP_URL_HOST );
		if ( preg_match( '/^172\.(1[6-9]|2\d|3[01])\./', $parsed_host ) || 'host.docker.internal' === $parsed_host ) {
			return (string) preg_replace( '/^(https?:\/\/)' . preg_quote( $parsed_host, '/' ) . '/', '$1localhost', $api_base );
		}

		return $api_base;
	}

	/**
	 * Display a WP admin notice when the bundle is missing (dev/WP_DEBUG only).
	 *
	 * @since 1.1.0
	 *
	 * @return void
	 */
	private function maybe_show_build_notice(): void {
		if ( ! defined( 'WP_DEBUG' ) || ! WP_DEBUG ) {
			return;
		}

		add_action(
			'admin_notices',
			static function (): void {
				printf(
					'<div class="notice notice-warning"><p>%s</p></div>',
					esc_html__( 'Trusteed: the admin-spa bundle has not been built. Run pnpm build in packages/wp-plugin.', 'trusteed-for-woocommerce' )
				);
			}
		);
	}
}
