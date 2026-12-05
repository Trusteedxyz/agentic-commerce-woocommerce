<?php

declare(strict_types=1);

/**
 * P11 (informe A1, 2026-11-23): el menú tenía DOS entradas «Trusteed»: la superior (SPA) y WooCommerce → Trusteed (la
 * pantalla de ajustes antigua, que sigue siendo el destino de «Conecta tu tienda»). La antigua se queda REGISTRADA
 * (alcanzable por URL, igual que Agent Readiness o Seguridad) y solo se oculta de la barra lateral en admin_head.
 */

namespace Trusteed\Tests\Unit {
    use PHPUnit\Framework\TestCase;

    final class LegacySettingsMenuHiddenTest extends TestCase
    {
        public function test_the_old_settings_page_stays_registered_but_leaves_the_woocommerce_sidebar(): void
        {
            $src = (string) file_get_contents(__DIR__ . '/../../includes/class-settings.php');
            // Se cuelga de admin_head (no de admin_menu): ver AdminRouterMenuTest, el acceso por URL se resuelve antes.
            $plugin = (string) file_get_contents(__DIR__ . '/../../includes/class-plugin.php');
            $this->assertMatchesRegularExpression(
                '/add_action\(\s*\'admin_head\',\s*array\(\s*\$this->settings,\s*\'hide_menu_entry\'\s*\)/',
                $plugin
            );
            $this->assertStringContainsString("remove_submenu_page( 'woocommerce', self::PAGE_SLUG )", $src);
            // Sigue registrada: el destino de «Conecta tu tienda» no puede dar «no tienes permiso».
            $this->assertMatchesRegularExpression("/add_submenu_page\(\s*'woocommerce'/", $src);
        }
    }
}
