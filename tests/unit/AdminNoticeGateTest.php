<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

if (!function_exists('get_current_screen')) {
    function get_current_screen()
    {
        return $GLOBALS['__gate_screen'] ?? null;
    }
}
if (!function_exists('get_current_user_id')) {
    function get_current_user_id(): int
    {
        return 7;
    }
}
if (!function_exists('get_user_meta')) {
    function get_user_meta($uid, $key, $single = false)
    {
        return $GLOBALS['__gate_meta'][$uid][$key] ?? '';
    }
}
if (!function_exists('update_user_meta')) {
    function update_user_meta($uid, $key, $value)
    {
        $GLOBALS['__gate_meta'][$uid][$key] = $value;
        return true;
    }
}

require_once __DIR__ . '/../../includes/class-admin-notice-gate.php';

if (!function_exists('wp_create_nonce')) {
    function wp_create_nonce($action) { return 'nonce-for:' . $action; }
}
if (!function_exists('esc_js')) {
    function esc_js($s) { return (string) $s; }
}
if (!function_exists('wp_add_inline_script')) {
    function wp_add_inline_script($h, $code, $pos = 'after')
    {
        $GLOBALS['trusteed_test_inline'][] = [$h, $code, $pos];
        return true;
    }
}

/** Avisos solo en Trusteed, WooCommerce y Plugins; uno descartado no vuelve hasta que el problema cambie. */
final class AdminNoticeGateTest extends TestCase
{
    protected function setUp(): void
    {
        $GLOBALS['__gate_meta']   = [];
        $GLOBALS['__gate_screen'] = null;
    }

    private function on(string $id): void
    {
        $GLOBALS['__gate_screen'] = (object) ['id' => $id];
    }

    public function test_it_shows_only_on_plugins_trusteed_and_woocommerce_screens(): void
    {
        foreach (['plugins', 'toplevel_page_trusteed', 'woocommerce_page_trusteed-settings', 'toplevel_page_woocommerce', 'woocommerce_page_wc-settings', 'woocommerce_page_wc-orders', 'edit-shop_order', 'shop_order', 'edit-product', 'product'] as $id) {
            $this->on($id);
            self::assertTrue(Trusteed_Admin_Notice_Gate::screen_allowed(), $id);
        }
        foreach (['dashboard', 'edit-post', 'post', 'options-general', 'themes', 'upload', 'users', 'tools', 'edit-page', 'update-core'] as $id) {
            $this->on($id);
            self::assertFalse(Trusteed_Admin_Notice_Gate::screen_allowed(), $id);
            self::assertFalse(Trusteed_Admin_Notice_Gate::should_show('x', 1), $id);
        }
    }

    public function test_trusteed_screens_are_marked_so_the_notice_is_not_dismissible_there(): void
    {
        foreach (['toplevel_page_trusteed', 'woocommerce_page_trusteed-settings'] as $id) {
            $this->on($id);
            self::assertTrue(Trusteed_Admin_Notice_Gate::on_trusteed_screen(), $id);
        }
        foreach (['plugins', 'toplevel_page_woocommerce', 'edit-shop_order'] as $id) {
            $this->on($id);
            self::assertFalse(Trusteed_Admin_Notice_Gate::on_trusteed_screen(), $id);
        }
    }

    public function test_reconnecting_forgets_the_hmac_notice_and_uninstall_removes_the_dismissals(): void
    {
        $settings = (string) file_get_contents(__DIR__ . '/../../includes/class-settings.php');
        self::assertSame(2, substr_count($settings, "Trusteed_Options::delete_option( 'enforcement_hmac_missing_notice' )"), 'alta con clave y alta con cuenta');
        self::assertStringContainsString("delete_metadata( 'user', 0, 'trusteed_dismissed_notices'", (string) file_get_contents(__DIR__ . '/../../uninstall.php'));
    }

    public function test_a_dismissal_made_elsewhere_is_ignored_on_trusteed_screens_when_the_notice_cannot_be_closed_there(): void
    {
        Trusteed_Admin_Notice_Gate::remember('hmac_missing', $this->fp(1));
        $this->on('plugins');
        self::assertFalse(Trusteed_Admin_Notice_Gate::should_show('hmac_missing', 1, true), 'descartado en Plugins');
        $this->on('toplevel_page_trusteed');
        self::assertTrue(Trusteed_Admin_Notice_Gate::should_show('hmac_missing', 1, true), 'en Trusteed vuelve');
        self::assertFalse(Trusteed_Admin_Notice_Gate::should_show('hmac_missing', 1), 'los demas avisos conservan su descarte');
    }

    public function test_the_dismiss_script_is_printed_only_on_allowed_screens(): void
    {
        foreach (['dashboard', 'edit-post', 'themes'] as $id) {
            $GLOBALS['trusteed_test_inline'] = [];
            $this->on($id);
            Trusteed_Admin_Notice_Gate::print_script();
            self::assertSame([], $GLOBALS['trusteed_test_inline'], $id);
        }
        foreach (['plugins', 'toplevel_page_trusteed', 'woocommerce_page_wc-settings'] as $id) {
            $GLOBALS['trusteed_test_inline'] = [];
            $this->on($id);
            Trusteed_Admin_Notice_Gate::print_script();
            self::assertCount(1, $GLOBALS['trusteed_test_inline'], $id);
        }
    }

    public function test_without_a_screen_it_does_not_show(): void
    {
        self::assertFalse(Trusteed_Admin_Notice_Gate::screen_allowed());
    }

    public function test_a_dismissed_notice_does_not_come_back_while_the_problem_is_the_same(): void
    {
        $this->on('plugins');
        self::assertTrue(Trusteed_Admin_Notice_Gate::should_show('config_drift', 1));
        Trusteed_Admin_Notice_Gate::remember('config_drift', $this->fp(1));
        self::assertFalse(Trusteed_Admin_Notice_Gate::should_show('config_drift', 1));
        self::assertTrue(Trusteed_Admin_Notice_Gate::should_show('hmac_missing', 1), 'otro aviso no se ve afectado');
    }

    public function test_it_comes_back_when_the_problem_changes_or_after_it_was_resolved(): void
    {
        $this->on('plugins');
        Trusteed_Admin_Notice_Gate::remember('config_drift', $this->fp(1));
        self::assertTrue(Trusteed_Admin_Notice_Gate::should_show('config_drift', 2), 'problema distinto');
        Trusteed_Admin_Notice_Gate::forget('config_drift');
        self::assertTrue(Trusteed_Admin_Notice_Gate::should_show('config_drift', 1), 'resuelto y reaparecido');
    }

    private function fp($problem): string
    {
        $m = new ReflectionMethod(Trusteed_Admin_Notice_Gate::class, 'fingerprint');
        $m->setAccessible(true);
        return $m->invoke(null, $problem);
    }
}
