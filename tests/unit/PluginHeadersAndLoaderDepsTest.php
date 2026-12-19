<?php

declare(strict_types=1);

/**
 * Preparación wp.org (2.5.22-wip):
 *  - El panel usa React/ReactDOM/jsx-runtime y wp.i18n de WordPress (externals): el script los declara como
 *    dependencias. `react-jsx-runtime` existe desde WP 6.6, así que `Requires at least` es 6.6.
 *  - `Tested up to` sólo en readme.txt (Plugin Check lo exige); `Requires Plugins: woocommerce` en la cabecera.
 */

use PHPUnit\Framework\TestCase;

final class PluginHeadersAndLoaderDepsTest extends TestCase
{
    private const ROOT = __DIR__ . '/../..';

    private function header(string $key): ?string
    {
        $src = (string) file_get_contents(self::ROOT . '/trusteed-for-woocommerce.php');
        $head = substr($src, 0, (int) strpos($src, '@package'));
        return 1 === preg_match('/^\s*\*\s*' . preg_quote($key, '/') . ':\s*(.+?)\s*$/mi', $head, $m) ? $m[1] : null;
    }

    private function readmeField(string $key): ?string
    {
        $src = (string) file_get_contents(self::ROOT . '/readme.txt');
        $head = substr($src, 0, (int) strpos($src, '== Description =='));
        return 1 === preg_match('/^' . preg_quote($key, '/') . ':\s*(.+?)\s*$/mi', $head, $m) ? $m[1] : null;
    }

    public function test_loader_declares_wordpress_provided_script_dependencies(): void
    {
        $src = (string) file_get_contents(self::ROOT . '/includes/admin/class-admin-spa-loader.php');
        $this->assertMatchesRegularExpression(
            "/wp_enqueue_script\(\s*self::HANDLE_PREFIX,\s*\\\$script_url,\s*array\(\s*'react',\s*'react-dom',\s*'react-jsx-runtime',\s*'wp-i18n'\s*\),/",
            $src
        );
    }

    public function test_plugin_header(): void
    {
        $this->assertNull($this->header('Tested up to'), 'Tested up to sólo en readme.txt');
        $this->assertSame('woocommerce', $this->header('Requires Plugins'));
        $this->assertSame('6.6', $this->header('Requires at least'));
        $this->assertNotNull($this->header('WC requires at least'));
        $this->assertNotNull($this->header('WC tested up to'));
    }

    public function test_the_own_woocommerce_check_is_kept(): void
    {
        $src = (string) file_get_contents(self::ROOT . '/trusteed-for-woocommerce.php');
        $this->assertStringContainsString('function agenticmcp_is_woocommerce_active', $src);
        $this->assertStringContainsString('agenticmcp_woocommerce_missing_notice', $src);
    }

    public function test_readme_fields(): void
    {
        $this->assertSame('trusteedxyz', $this->readmeField('Contributors'));
        $this->assertSame('6.6', $this->readmeField('Requires at least'));
        $this->assertNull($this->readmeField('WC requires at least'));
        $this->assertNull($this->readmeField('WC tested up to'));
        $this->assertSame($this->header('Version'), $this->readmeField('Stable tag'));
    }

    public function test_readme_install_via_directory_first_and_has_source_code_section(): void
    {
        $src = (string) file_get_contents(self::ROOT . '/readme.txt');
        $install = substr($src, (int) strpos($src, '== Installation =='), 900);
        $this->assertStringContainsString('Plugins > Add New', $install);
        $this->assertStringContainsString('"Trusteed for WooCommerce"', $install);
        $this->assertLessThan(strpos($install, 'Upload Plugin'), strpos($install, 'search'));
        $this->assertStringContainsString('== Source code ==', $src);
        $this->assertStringNotContainsString('draft: URL', $src);
        $this->assertStringContainsString('https://github.com/Trusteedxyz/agentic-commerce-woocommerce/tree/v2.5.22/sources', $src);
        $this->assertStringContainsString('sh scripts/verify-build.sh', $src);
        $this->assertStringContainsString('only accepts restricted keys', $src);
        $this->assertStringContainsString('rk_', $src);
    }

    public function test_zip_script_is_coherent_with_the_slug(): void
    {
        $sh = (string) file_get_contents(self::ROOT . '/build-zip.sh');
        $this->assertStringContainsString('PLUGIN_SLUG="trusteed-for-woocommerce"', $sh);
        $this->assertStringNotContainsString('agenticmcpstores-for-woocommerce', $sh);
        $this->assertStringNotContainsString('Woo Marketplace', $sh);
        $this->assertDoesNotMatchRegularExpression('/cp[^\n]*PRIVACY_POLICY\.md/', $sh);
        $this->assertStringContainsString('assets/screenshots', $sh);
        $this->assertStringContainsString('assets/video-preview-*.gif', $sh);
    }
}
