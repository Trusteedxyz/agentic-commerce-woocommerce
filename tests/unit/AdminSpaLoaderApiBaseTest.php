<?php

declare(strict_types=1);

/**
 * P6 (A1, 2026-11-23) — el SPA del plugin da prioridad al `apiBase` que le entrega PHP sobre la constante grabada
 * al compilar (antes ocurría al revés y el panel hablaba SIEMPRE con producción). Como ahora ese valor decide a
 * qué servidor llama el navegador, solo puede salir de una base que la lista de hosts permitidos acepta; una
 * `api_base_url` manipulada se sustituye por la base por defecto.
 */

if (!defined('ABSPATH')) {
    define('ABSPATH', '/tmp/abspath-stub/');
}
if (!function_exists('untrailingslashit')) {
    function untrailingslashit($value)
    {
        return rtrim((string) $value, '/\\');
    }
}
if (!function_exists('wp_parse_url')) {
    function wp_parse_url($url, $component = -1)
    {
        return parse_url((string) $url, $component);
    }
}

require_once __DIR__ . '/../../includes/admin/class-token-broker.php';
require_once __DIR__ . '/../../includes/admin/class-admin-spa-loader.php';

use PHPUnit\Framework\TestCase;

final class AdminSpaLoaderApiBaseTest extends TestCase
{
    private const DEFAULT_BASE = 'https://api.trusteed.xyz';

    public function test_an_allowed_https_trusteed_host_is_passed_through_without_trailing_slash(): void
    {
        $this->assertSame(
            'https://staging-api.trusteed.xyz',
            Trusteed_Admin_Spa_Loader::resolve_spa_api_base('https://staging-api.trusteed.xyz/', self::DEFAULT_BASE)
        );
        $this->assertSame(
            'https://api.trusteed.xyz',
            Trusteed_Admin_Spa_Loader::resolve_spa_api_base('https://api.trusteed.xyz', self::DEFAULT_BASE)
        );
    }

    /**
     * @dataProvider notAllowedProvider
     */
    public function test_anything_else_falls_back_to_the_default_base(string $stored): void
    {
        $this->assertSame(
            self::DEFAULT_BASE,
            Trusteed_Admin_Spa_Loader::resolve_spa_api_base($stored, self::DEFAULT_BASE . '/')
        );
    }

    /** @return array<string,array{string}> */
    public static function notAllowedProvider(): array
    {
        return [
            'host ajeno'                       => ['https://evil.example'],
            'subdominio parecido'              => ['https://api.trusteed.xyz.evil.example'],
            'http sin TLS en host de Trusteed' => ['http://api.trusteed.xyz'],
            'esquema raro'                     => ['javascript:alert(1)'],
            'vacío'                            => [''],
            'sin host'                         => ['https://'],
        ];
    }
}
