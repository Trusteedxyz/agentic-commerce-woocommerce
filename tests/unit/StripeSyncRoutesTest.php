<?php

declare(strict_types=1);

/**
 * B4 (wp.org, G7): el comerciante puede dejar de compartir la clave de Stripe desde el plugin.
 * DELETE sobre la misma ruta que GET/POST, con el mismo permission_callback; borra el opt-in
 * (igual que PayPal: no llama a la plataforma) y un cambio posterior en Stripe ya no re-entrega la clave.
 */

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/AgentOrdersFakes.php'; // WP_REST_Response mínima.
require_once __DIR__ . '/../../includes/class-stripe-sync.php';
require_once __DIR__ . '/../../includes/admin/class-stripe-sync-routes.php';

if (!class_exists('WP_REST_Request')) {
    class WP_REST_Request
    {
    }
}
if (!class_exists('WP_REST_Server')) {
    class WP_REST_Server
    {
        public const READABLE  = 'GET';
        public const CREATABLE = 'POST';
        public const DELETABLE = 'DELETE';
    }
}
if (!function_exists('register_rest_route')) {
    function register_rest_route($ns, $route, $args = [])
    {
        $GLOBALS['__trusteed_test_routes'][] = [$ns, $route, $args];
        return true;
    }
}
if (!function_exists('wp_parse_url')) {
    function wp_parse_url($url, $component = -1)
    {
        return parse_url($url, $component);
    }
}
if (!class_exists('Trusteed_Logger')) {
    class Trusteed_Logger
    {
        public static function error($m): void
        {
        }
    }
}

final class StripeSyncRoutesTest extends TestCase
{
    private const RK = 'rk_' . 'test_' . 'AAAAAAAAAAAAAAAAAAAAAAAAAAAA';
    private const RK2 = 'rk_' . 'test_' . 'EEEEEEEEEEEEEEEEEEEEEEEEEEEE';

    protected function setUp(): void
    {
        $GLOBALS['__amcp_options_store']       = [];
        $GLOBALS['__amcp_option_calls']        = [];
        $GLOBALS['__trusteed_test_routes']     = [];
        $GLOBALS['__amcp_wp_remote_post_calls'] = 0;
        $GLOBALS['__amcp_wp_remote_post_response'] = null;
        Stub_Captured_Hooks_Registry::$hooks   = [];
    }

    private function routes(): Trusteed_Stripe_Sync_Routes
    {
        $broker = new class {
            public function request_token()
            {
                return new WP_REST_Response(['token' => 'tok-1'], 200);
            }

            public function check_permission($request)
            {
                return true;
            }
        };
        $r = new Trusteed_Stripe_Sync_Routes($broker, 'https://api.trusteed.xyz');
        $r->init();
        return $r;
    }

    public function test_delete_se_registra_en_la_misma_ruta_con_el_mismo_permiso(): void
    {
        $r = $this->routes();
        foreach (Stub_Captured_Hooks_Registry::$hooks['rest_api_init'] as $cb) {
            $cb();
        }
        $this->assertCount(1, $GLOBALS['__trusteed_test_routes']);
        [$ns, $route, $handlers] = $GLOBALS['__trusteed_test_routes'][0];
        $this->assertSame('trusteed/v1', $ns);
        $this->assertSame('/stripe-sync', $route);
        $byMethod = [];
        foreach ($handlers as $h) {
            $byMethod[$h['methods']] = $h;
        }
        $this->assertSame(['GET', 'POST', 'DELETE'], array_keys($byMethod));
        $perm = $byMethod['GET']['permission_callback'];
        $this->assertSame($perm, $byMethod['POST']['permission_callback']);
        $this->assertSame($perm, $byMethod['DELETE']['permission_callback']);
        $this->assertSame('check_permission', $perm[1]);
        $this->assertSame([$r, 'handle_disable'], $byMethod['DELETE']['callback']);
    }

    public function test_delete_borra_el_opt_in_y_responde_200_enabled_false(): void
    {
        $r = $this->routes();
        update_option(Trusteed_Stripe_Sync::OPTION_ENABLED, true);
        $res = $r->handle_disable(new WP_REST_Request());
        $this->assertSame(200, $res->get_status());
        $this->assertSame(['enabled' => false], $res->get_data());
        $this->assertFalse(get_option(Trusteed_Stripe_Sync::OPTION_ENABLED, false));
        $this->assertSame(0, $GLOBALS['__amcp_wp_remote_post_calls'], 'desactivar no llama a la plataforma');
    }

    public function test_con_opt_in_un_cambio_de_clave_se_re_entrega_y_tras_delete_ya_no(): void
    {
        $r = $this->routes();
        update_option(Trusteed_Stripe_Sync::OPTION_ENABLED, true);
        $old = ['testmode' => 'yes', 'test_secret_key' => self::RK];
        $new = ['testmode' => 'yes', 'test_secret_key' => self::RK2];
        $r->on_stripe_settings_updated($old, $new);
        $this->assertSame(1, $GLOBALS['__amcp_wp_remote_post_calls'], 'control: con opt-in se entrega');

        $r->handle_disable(new WP_REST_Request());
        $r->on_stripe_settings_updated($new, ['testmode' => 'yes', 'test_secret_key' => self::RK]);
        $this->assertSame(1, $GLOBALS['__amcp_wp_remote_post_calls'], 'tras DELETE no se re-entrega');
    }

    public function test_status_con_sk_informa_del_rechazo_sin_la_clave(): void
    {
        $r  = $this->routes();
        $sk = 'sk_' . 'test_' . 'FFFFFFFFFFFFFFFFFFFFFFFFFFFF';
        update_option(Trusteed_Stripe_Sync::STRIPE_SETTINGS_OPTION, ['testmode' => 'yes', 'test_secret_key' => $sk]);
        $d = $r->handle_status(new WP_REST_Request())->get_data();
        $this->assertFalse($d['available']);
        $this->assertSame('secret_key_not_allowed', $d['rejected_reason']);
        $this->assertStringNotContainsString($sk, (string) json_encode($d));
    }
}
