<?php

declare(strict_types=1);

/**
 * B3 (revisión wp.org, G7): el formulario de alta dice qué se envía y enlaza Términos y Privacidad
 * justo antes del botón «Connect my store». Gate sobre el fuente (el formulario es HTML de render).
 */

use PHPUnit\Framework\TestCase;

final class SettingsOnboardDisclosureTest extends TestCase
{
    private function formHtml(): string
    {
        $src = (string) file_get_contents(__DIR__ . '/../../includes/class-settings.php');
        $btn = strpos($src, 'id="amcp-onboard-btn"');
        $this->assertNotFalse($btn, 'botón de alta presente');
        return substr($src, max(0, $btn - 2500), 2500);
    }

    public function test_disclosure_sits_right_before_the_button_and_is_translatable(): void
    {
        $html = $this->formHtml();
        $this->assertStringContainsString('amcp-onboard-disclosure', $html);
        $this->assertMatchesRegularExpression('/__\(\s*\'When you click "Connect my store"[^\']*\',\s*\'trusteed-for-woocommerce\'/', $html);
        $this->assertStringContainsString('wp_kses(', $html);
    }

    public function test_disclosure_links_terms_and_privacy_escaped(): void
    {
        $html = $this->formHtml();
        $this->assertStringContainsString("esc_url( 'https://trusteed.xyz/en/terms' )", $html);
        $this->assertStringContainsString("esc_url( 'https://trusteed.xyz/en/privacy' )", $html);
    }

    public function test_disclosure_names_exactly_what_onboard_sends(): void
    {
        $html = $this->formHtml();
        foreach (['email and password', 'store URL and name', 'WooCommerce version', 'not stored in WordPress'] as $what) {
            $this->assertStringContainsString($what, $html);
        }
        $this->assertDoesNotMatchRegularExpression('/sales|price|pricing|revenue/i', $html);
        // Lo enviado de verdad: Trusteed_Api_Client::onboard.
        $client = (string) file_get_contents(__DIR__ . '/../../includes/class-api-client.php');
        $body = substr($client, (int) strpos($client, 'function onboard('), 900);
        foreach (['email', 'password', 'site_url', 'wc_version', 'store_name'] as $k) {
            $this->assertStringContainsString("'$k'", $body);
        }
    }
}
