<?php
/**
 * SPA mount template — renders the root div where the React SPA attaches.
 *
 * SECURITY: Zero data-attributes with tokens or secrets (constraint C-003).
 * All sensitive data flows through the REST token-broker endpoint, not the DOM.
 *
 * Expected variables provided by the caller (Trusteed_Admin_Router::render_spa_shell):
 *   @var string $section One of 'trust-center' | 'merchant-center' | 'settings' |
 *                        'inicio' | 'mis-ventas' | 'mis-reglas' | 'seguridad' | 'agentes'.
 *
 * @package Trusteed
 * @since   1.2.0
 */

// Prevent direct access.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Validate section against the allowlist — default to 'trust-center' if unknown.
$trusteed_allowed_sections = array(
	'trust-center',
	'merchant-center',
	'settings',
	'payment-methods',
	'inicio',
	'mis-ventas',
	'mis-reglas',
	'seguridad',
	'agentes',
	// spec 065 F1 — sin esta entrada la página de readiness caía en silencio a
	// 'trust-center': el comerciante entraba por «Agent Readiness» y veía otro panel.
	'agent-readiness',
);
$trusteed_safe_section     = in_array( $section ?? '', $trusteed_allowed_sections, true ) ? $section : 'trust-center';
?>
<div
	id="amcp-root"
	data-section="<?php echo esc_attr( $trusteed_safe_section ); ?>"
>
	<?php /* Loading fallback — replaced by the React SPA on mount. */ ?>
	<div class="amcp-loading" style="padding:20px;color:#666;font-family:sans-serif">
		<?php esc_html_e( 'Loading Trusteed...', 'trusteed-for-woocommerce' ); ?>
	</div>
</div>
