<?php

declare(strict_types=1);

/**
 * P8 (informe A1, 2026-11-23): la tienda se creaba con su URL como nombre (`stores.name = "http://localhost:8091"`)
 * porque `ajax_onboard` no pasaba `store_name` a `onboard()` aunque el cliente y la API ya lo aceptaban.
 * Gate de cableado sobre el fuente: el alta por correo envía el nombre del sitio.
 */

use PHPUnit\Framework\TestCase;

final class OnboardSendsStoreNameTest extends TestCase
{
    public function test_ajax_onboard_passes_the_site_name_to_the_api_client(): void
    {
        $src = (string) file_get_contents(__DIR__ . '/../../includes/class-settings.php');
        $start = strpos($src, 'function ajax_onboard');
        $this->assertNotFalse($start);
        $body = substr($src, $start, 2500);

        $this->assertMatchesRegularExpression('/get_bloginfo\(\s*[\'"]name[\'"]\s*\)/', $body, 'lee el nombre del sitio');
        $this->assertMatchesRegularExpression(
            '/->onboard\(\s*\$email,\s*\$password,\s*\$site_url,\s*\$wc_version,\s*\$store_name\s*\)/',
            $body,
            'se lo pasa a onboard()'
        );
    }
}
