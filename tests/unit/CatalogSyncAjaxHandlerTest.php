<?php

declare(strict_types=1);

/**
 * P1 (A1, 2026-11-23) — el botón «Sync catalog now» del plugin decía «Catalog sync completed successfully» y
 * dejaba 0 productos en la base.
 *
 * Causa: DOS callbacks colgaban de la misma acción AJAX `agenticmcp_sync_catalog`. El de `Trusteed_Settings` se
 * registraba primero, solo refrescaba el registro de la tienda (`register_store`), respondía éxito y terminaba la
 * petición (`wp_send_json_*` hace `wp_die`), así que el que sincroniza de verdad nunca corría. Y aunque hubiera
 * corrido, esperaba el nonce en `$_POST['nonce']` mientras el JS manda `_ajax_nonce`.
 *
 * Aquí se fija: (1) una sola acción registrada para esa acción AJAX, (2) el manejador real acepta el nonce que
 * manda el JS, (3) dice la verdad: errores → error con el motivo; cero productos → no presume de sincronizar.
 */

if (!defined('ABSPATH')) {
    define('ABSPATH', '/tmp/abspath-stub/');
}

// Misma forma que el de CatalogSyncAsyncHooksTest (que cuenta llamadas): PHPUnit carga los ficheros en orden
// alfabético y la primera definición de la clase gana para todos los tests.
if (!class_exists('Trusteed_Api_Client')) {
    class Trusteed_Api_Client
    {
        public int $calls = 0;

        public function post(string $endpoint, array $body)
        {
            $this->calls++;
            return ['status' => 200, 'body' => []];
        }
    }
}

/** Respuesta de wp_send_json_*: se lanza como excepción para cortar el flujo como hace wp_die(). */
final class Amcp_Ajax_Response extends RuntimeException
{
    public bool $success;
    /** @var mixed */
    public $data;
    public ?int $status;

    public function __construct(bool $success, $data, ?int $status)
    {
        parent::__construct($success ? 'success' : 'error');
        $this->success = $success;
        $this->data    = $data;
        $this->status  = $status;
    }
}

if (!function_exists('wp_send_json_success')) {
    function wp_send_json_success($data = null, $status = null): void
    {
        throw new Amcp_Ajax_Response(true, $data, $status);
    }
}
if (!function_exists('wp_send_json_error')) {
    function wp_send_json_error($data = null, $status = null): void
    {
        throw new Amcp_Ajax_Response(false, $data, $status);
    }
}
// `wp_verify_nonce` es compartido con WebmcpCheckoutEndpointTest: vive en wp-stubs.php (versión canónica) para que
// ninguno de los dos pise al otro según el orden de carga.
if (!function_exists('current_user_can')) {
    function current_user_can($cap): bool
    {
        // Sin valor explícito (otros tests) se comporta como «sí puede»; este test lo fija con $GLOBALS['__amcp_can'].
        return !array_key_exists('__amcp_can', $GLOBALS) || (bool) $GLOBALS['__amcp_can'];
    }
}

require_once __DIR__ . '/../../includes/class-catalog-sync.php';

use PHPUnit\Framework\TestCase;

/** El resultado de la sincronización se fija desde el test: lo que se prueba aquí es el manejador, no el HTTP. */
final class Amcp_Catalog_Sync_Fake extends Trusteed_Catalog_Sync
{
    /** @var array<string,mixed> */
    public array $result = [];
    public int $calls = 0;

    public function sync_full_catalog()
    {
        $this->calls++;
        return $this->result;
    }
}

final class CatalogSyncAjaxHandlerTest extends TestCase
{
    private Amcp_Catalog_Sync_Fake $sync;

    protected function setUp(): void
    {
        $this->sync   = new Amcp_Catalog_Sync_Fake(new Trusteed_Api_Client());
        $GLOBALS['__amcp_can'] = true;
        $_POST = [];
    }

    protected function tearDown(): void
    {
        $_POST = [];
        unset($GLOBALS['__amcp_can']);
    }

    private function call(): Amcp_Ajax_Response
    {
        try {
            $this->sync->ajax_sync_catalog();
        } catch (Amcp_Ajax_Response $r) {
            return $r;
        }
        $this->fail('El manejador no respondió con wp_send_json_*');
    }

    /** @return array<string,mixed> */
    private function sync_result(int $synced, int $errors, int $created = 0, int $updated = 0): array
    {
        return [
            'total_synced'  => $synced,
            'total_created' => $created,
            'total_updated' => $updated,
            'total_errors'  => $errors,
            'last_sync'     => 0 === $errors ? '2026-11-23T10:00:00+00:00' : null,
        ];
    }

    public function test_only_one_callback_is_registered_for_the_action(): void
    {
        $files = array_merge(
            glob(__DIR__ . '/../../includes/*.php') ?: [],
            glob(__DIR__ . '/../../includes/admin/*.php') ?: [],
            [__DIR__ . '/../../trusteed-for-woocommerce.php']
        );
        $found = [];
        foreach ($files as $f) {
            $src = (string) file_get_contents($f);
            if (preg_match_all('/add_action\(\s*[\'"]wp_ajax_agenticmcp_sync_catalog[\'"]/', $src, $m)) {
                foreach ($m[0] as $_) {
                    $found[] = basename($f);
                }
            }
        }
        $this->assertSame(
            ['class-plugin.php'],
            $found,
            'Dos callbacks en la misma acción AJAX: el primero registrado responde y termina la petición, y el otro no corre nunca.'
        );
    }

    public function test_settings_class_no_longer_defines_a_sync_handler(): void
    {
        $src = (string) file_get_contents(__DIR__ . '/../../includes/class-settings.php');
        $this->assertStringNotContainsString('function ajax_sync_catalog', $src);
    }

    public function test_accepts_the_nonce_the_settings_js_sends(): void
    {
        $_POST['_ajax_nonce'] = 'nonce-bueno';
        $this->sync->result   = $this->sync_result(3, 0, 3, 0);
        $r = $this->call();
        $this->assertTrue($r->success);
        $this->assertSame(1, $this->sync->calls, 'tiene que sincronizar de verdad');
    }

    public function test_still_accepts_the_legacy_nonce_field(): void
    {
        $_POST['nonce']     = 'nonce-bueno';
        $this->sync->result = $this->sync_result(1, 0);
        $this->assertTrue($this->call()->success);
    }

    public function test_rejects_missing_or_wrong_nonce_without_syncing(): void
    {
        $r = $this->call();
        $this->assertFalse($r->success);
        $this->assertSame(403, $r->status);
        $_POST['_ajax_nonce'] = 'malo';
        $this->assertFalse($this->call()->success);
        $this->assertSame(0, $this->sync->calls);
    }

    public function test_rejects_users_without_capability_without_syncing(): void
    {
        $_POST['_ajax_nonce']  = 'nonce-bueno';
        $GLOBALS['__amcp_can'] = false;
        $r = $this->call();
        $this->assertFalse($r->success);
        $this->assertSame(403, $r->status);
        $this->assertSame(0, $this->sync->calls);
    }

    public function test_success_message_says_how_many_products_were_sent(): void
    {
        $_POST['_ajax_nonce'] = 'nonce-bueno';
        $this->sync->result   = $this->sync_result(5, 0, 4, 1);
        $r = $this->call();
        $this->assertTrue($r->success);
        $this->assertStringContainsString('5', $r->data['message']);
        $this->assertSame(5, $r->data['total_synced']);
    }

    public function test_errors_are_reported_as_an_error_with_the_reason_not_as_success(): void
    {
        $_POST['_ajax_nonce'] = 'nonce-bueno';
        $this->sync->result   = $this->sync_result(2, 1);
        $r = $this->call();
        $this->assertFalse($r->success, 'un lote rechazado no puede presentarse como «sincronización completada»');
        $this->assertStringContainsString('1', $r->data['message']);
        $this->assertNull($r->status, 'sin código HTTP de error: el JS solo enseña el mensaje cuando la petición HTTP va bien');
    }

    public function test_skipped_products_are_reported_even_when_none_was_sent(): void
    {
        $_POST['_ajax_nonce'] = 'nonce-bueno';
        $this->sync->result   = ['total_skipped' => 2] + $this->sync_result(0, 0);
        $r = $this->call();
        $this->assertTrue($r->success);
        $this->assertStringContainsString('2 product(s) were skipped', $r->data['message']);
        $this->assertStringNotContainsString('no published products', $r->data['message']);
    }

    public function test_zero_products_does_not_claim_a_sync(): void
    {
        $_POST['_ajax_nonce'] = 'nonce-bueno';
        $this->sync->result   = $this->sync_result(0, 0);
        $r = $this->call();
        $this->assertTrue($r->success);
        $this->assertStringNotContainsStringIgnoringCase('completed successfully', $r->data['message']);
        $this->assertStringContainsStringIgnoringCase('no published products', $r->data['message']);
    }
}
