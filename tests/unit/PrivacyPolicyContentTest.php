<?php

declare(strict_types=1);

/**
 * B7 (wp.org, G7): el plugin añade su texto a la guía de privacidad de WordPress
 * (Ajustes > Privacidad) con lo que envía de verdad a Trusteed, sin inventar.
 */

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-privacy-policy-content.php';

if (!function_exists('wp_add_privacy_policy_content')) {
    function wp_add_privacy_policy_content($plugin_name, $policy_text): void
    {
        $GLOBALS['__trusteed_privacy_calls'][] = [$plugin_name, $policy_text];
    }
}
if (!function_exists('esc_html__')) {
    function esc_html__($t, $d = null)
    {
        return $t;
    }
}
if (!function_exists('esc_html')) {
    function esc_html($t)
    {
        return htmlspecialchars((string) $t, ENT_QUOTES);
    }
}
if (!function_exists('esc_url')) {
    function esc_url($u)
    {
        return $u;
    }
}
if (!function_exists('wp_kses_post')) {
    function wp_kses_post($s)
    {
        return $s;
    }
}

final class PrivacyPolicyContentTest extends TestCase
{
    protected function setUp(): void
    {
        $GLOBALS['__trusteed_privacy_calls'] = [];
        Stub_Captured_Hooks_Registry::$hooks = [];
    }

    public function test_register_hooks_admin_init_and_adds_the_content_under_the_plugin_name(): void
    {
        Trusteed_Privacy_Policy_Content::register();
        $this->assertNotEmpty(Stub_Captured_Hooks_Registry::$hooks['admin_init'] ?? []);
        foreach (Stub_Captured_Hooks_Registry::$hooks['admin_init'] as $cb) {
            $cb();
        }
        $this->assertCount(1, $GLOBALS['__trusteed_privacy_calls']);
        $this->assertSame('Trusteed for WooCommerce', $GLOBALS['__trusteed_privacy_calls'][0][0]);
        $this->assertSame(Trusteed_Privacy_Policy_Content::content(), $GLOBALS['__trusteed_privacy_calls'][0][1]);
    }

    public function test_content_describes_what_is_really_sent_and_what_is_not(): void
    {
        $c = Trusteed_Privacy_Policy_Content::content();
        foreach (['coupon codes', 'billing and shipping country', 'payment method', 'every checkout', 'Completed', 'https://trusteed.xyz/en/privacy', 'https://trusteed.xyz/en/terms'] as $must) {
            $this->assertStringContainsString($must, $c);
        }
        // Lo que NO se envía (readme «External services»).
        $this->assertStringContainsString("names, email addresses, phone numbers or street addresses", $c);
        // P4b: datos técnicos de instalación, fecha de las páginas legales, user ID del panel, firma de agentes.
        foreach (['last-modified', 'user ID', 'signature', 'installation identifiers', 'reason code', 'never cookies'] as $must) {
            $this->assertStringContainsString($must, $c);
        }
        $this->assertDoesNotMatchRegularExpression('/\b(sales|revenue|price[sd]? (plan|tier))\b/i', $c);
    }

    public function test_content_is_translatable(): void
    {
        $src = (string) file_get_contents(__DIR__ . '/../../includes/class-privacy-policy-content.php');
        $this->assertStringContainsString("'trusteed-for-woocommerce'", $src);
        $this->assertStringNotContainsString('load_plugin_textdomain', $src);
    }

    public function test_plugin_registers_it(): void
    {
        $plugin = (string) file_get_contents(__DIR__ . '/../../includes/class-plugin.php');
        $this->assertStringContainsString('class-privacy-policy-content.php', $plugin);
        $this->assertStringContainsString('Trusteed_Privacy_Policy_Content::register()', $plugin);
    }
}
