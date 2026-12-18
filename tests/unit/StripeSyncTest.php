<?php

declare(strict_types=1);

/**
 * Sincronización de la cuenta Stripe del plugin de WooCommerce con la
 * plataforma. La clave secreta se lee de `woocommerce_stripe_settings`, se
 * envía UNA vez al endpoint embed de conexión y no se devuelve a quien llama.
 */

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-stripe-sync.php';

final class StripeSyncTest extends TestCase
{
    public static function setUpBeforeClass(): void
    {
        if (!function_exists('wp_parse_url')) {
            function wp_parse_url($url, $component = -1)
            {
                return parse_url($url, $component);
            }
        }
    }

    // Claves ficticias, construidas por partes para no dejar un literal con forma de clave real.
    // B4 (wp.org): sólo se acepta la clave restringida rk_; las fixtures de éxito son rk_.
    private const TEST_KEY = 'rk_' . 'test_' . 'AAAAAAAAAAAAAAAAAAAAAAAAAAAA';
    private const LIVE_KEY = 'rk_' . 'live_' . 'BBBBBBBBBBBBBBBBBBBBBBBBBBBB';
    private const SK_TEST  = 'sk_' . 'test_' . 'CCCCCCCCCCCCCCCCCCCCCCCCCCCC';
    private const SK_LIVE  = 'sk_' . 'live_' . 'DDDDDDDDDDDDDDDDDDDDDDDDDDDD';

    public function test_testmode_usa_la_clave_de_test(): void
    {
        $c = Trusteed_Stripe_Sync::read_credentials([
            'enabled' => 'yes', 'testmode' => 'yes',
            'test_secret_key' => self::TEST_KEY, 'secret_key' => self::LIVE_KEY,
        ]);
        $this->assertSame(['secret_key' => self::TEST_KEY, 'mode' => 'test'], $c);
    }

    public function test_modo_live_usa_la_clave_live(): void
    {
        $c = Trusteed_Stripe_Sync::read_credentials([
            'testmode' => 'no', 'test_secret_key' => self::TEST_KEY, 'secret_key' => self::LIVE_KEY,
        ]);
        $this->assertSame(['secret_key' => self::LIVE_KEY, 'mode' => 'live'], $c);
    }

    public function test_sin_clave_o_con_formato_ajeno_devuelve_null(): void
    {
        $this->assertNull(Trusteed_Stripe_Sync::read_credentials([]));
        $this->assertNull(Trusteed_Stripe_Sync::read_credentials(['testmode' => 'yes', 'test_secret_key' => '']));
        // La publicable no es una clave secreta.
        $this->assertNull(Trusteed_Stripe_Sync::read_credentials(['testmode' => 'yes', 'test_secret_key' => 'pk_' . 'test_' . 'AAAAAAAAAAAAAAAAAAAAAAAAAAAA']));
        // rk_ demasiado corta.
        $this->assertNull(Trusteed_Stripe_Sync::read_credentials(['testmode' => 'yes', 'test_secret_key' => 'rk_' . 'test_' . 'AAAA']));
        // La clave live no vale con testmode activo: no se adivina el modo.
        $this->assertNull(Trusteed_Stripe_Sync::read_credentials(['testmode' => 'yes', 'test_secret_key' => self::LIVE_KEY]));
    }

    public function test_clave_restringida_rk_se_acepta_en_ambos_modos(): void
    {
        $rk_test = 'rk_' . 'test_' . 'AAAAAAAAAAAAAAAAAAAAAAAAAAAA';
        $rk_live = 'rk_' . 'live_' . 'BBBBBBBBBBBBBBBBBBBBBBBBBBBB';
        $this->assertSame(
            ['secret_key' => $rk_test, 'mode' => 'test'],
            Trusteed_Stripe_Sync::read_credentials(['testmode' => 'yes', 'test_secret_key' => $rk_test])
        );
        $this->assertSame(
            ['secret_key' => $rk_live, 'mode' => 'live'],
            Trusteed_Stripe_Sync::read_credentials(['testmode' => 'no', 'secret_key' => $rk_live])
        );
        // El modo sigue saliendo del prefijo: rk_live con testmode activo no se adivina.
        $this->assertNull(Trusteed_Stripe_Sync::read_credentials(['testmode' => 'yes', 'test_secret_key' => $rk_live]));
    }

    public function test_describe_no_expone_la_clave(): void
    {
        $d = Trusteed_Stripe_Sync::describe(['testmode' => 'yes', 'test_secret_key' => self::TEST_KEY], true);
        $this->assertTrue($d['available']);
        $this->assertSame('test', $d['mode']);
        $this->assertSame('AAAA', $d['last4']);
        $this->assertTrue($d['enabled']);
        $this->assertStringNotContainsString(self::TEST_KEY, (string) json_encode($d));
    }

    public function test_describe_sin_clave_no_esta_disponible(): void
    {
        $d = Trusteed_Stripe_Sync::describe([], false);
        $this->assertFalse($d['available']);
        $this->assertFalse($d['enabled']);
    }

    public function test_sync_envia_la_clave_una_vez_con_el_token_embed(): void
    {
        $sent = [];
        $sync = new Trusteed_Stripe_Sync(
            static fn() => 'tok-123',
            'https://api.trusteed.xyz',
            static function (string $url, array $args) use (&$sent): array {
                $sent = ['url' => $url, 'args' => $args];
                return ['status' => 200, 'body' => '{"success":true}'];
            }
        );
        $r = $sync->sync(['testmode' => 'yes', 'test_secret_key' => self::TEST_KEY]);

        $this->assertTrue($r['ok']);
        $this->assertSame('test', $r['mode']);
        $this->assertSame('https://api.trusteed.xyz/v1/embed/merchant/payment-methods/stripe/connect', $sent['url']);
        $this->assertSame('Bearer tok-123', $sent['args']['headers']['Authorization']);
        $this->assertSame(['flow' => 'apiKey', 'apiKey' => self::TEST_KEY, 'force' => true], json_decode($sent['args']['body'], true));
        $this->assertStringNotContainsString(self::TEST_KEY, (string) json_encode($r));
    }

    public function test_sync_sin_clave_no_llama_a_la_api(): void
    {
        $calls = 0;
        $sync = new Trusteed_Stripe_Sync(
            static fn() => 'tok',
            'https://api.trusteed.xyz',
            static function () use (&$calls): array {
                $calls++;
                return ['status' => 200, 'body' => '{}'];
            }
        );
        $r = $sync->sync([]);
        $this->assertFalse($r['ok']);
        $this->assertSame('no_stripe_key', $r['code']);
        $this->assertSame(0, $calls);
    }

    public function test_sync_sin_token_no_envia_la_clave(): void
    {
        $calls = 0;
        $sync = new Trusteed_Stripe_Sync(
            static fn() => null,
            'https://api.trusteed.xyz',
            static function () use (&$calls): array {
                $calls++;
                return ['status' => 200, 'body' => '{}'];
            }
        );
        $r = $sync->sync(['testmode' => 'yes', 'test_secret_key' => self::TEST_KEY]);
        $this->assertSame('token_unavailable', $r['code']);
        $this->assertSame(0, $calls);
    }

    public function test_sync_rechazo_de_la_plataforma_devuelve_su_codigo_sin_la_clave(): void
    {
        $sync = new Trusteed_Stripe_Sync(
            static fn() => 'tok',
            'https://api.trusteed.xyz',
            static fn(): array => ['status' => 422, 'body' => '{"error":"demo_store_requires_test_key"}']
        );
        $r = $sync->sync(['testmode' => 'no', 'secret_key' => self::LIVE_KEY]);
        $this->assertFalse($r['ok']);
        $this->assertSame('platform_rejected', $r['code']);
        $this->assertSame('demo_store_requires_test_key', $r['reason']);
        $this->assertStringNotContainsString(self::LIVE_KEY, (string) json_encode($r));
    }

    public function test_sync_rechaza_una_base_api_ajena(): void
    {
        $calls = 0;
        $sync = new Trusteed_Stripe_Sync(
            static fn() => 'tok',
            'https://evil.example.com',
            static function () use (&$calls): array {
                $calls++;
                return ['status' => 200, 'body' => '{}'];
            }
        );
        $r = $sync->sync(['testmode' => 'yes', 'test_secret_key' => self::TEST_KEY]);
        $this->assertSame('api_host_not_allowed', $r['code']);
        $this->assertSame(0, $calls);
    }

    public function test_l1_un_3xx_es_rechazo_sin_cuerpo(): void
    {
        $sync = new Trusteed_Stripe_Sync(
            static fn() => 't',
            'https://api.trusteed.xyz',
            static fn(): array => ['status' => 302, 'body' => '{"error":"ignorado_por_ser_3xx"}']
        );
        $r = $sync->sync(['testmode' => 'yes', 'test_secret_key' => self::TEST_KEY]);
        $this->assertSame('platform_rejected', $r['code']);
        $this->assertSame('http_302', $r['reason']);
    }

    public function test_b4_la_clave_secreta_sk_ya_no_se_acepta(): void
    {
        $this->assertNull(Trusteed_Stripe_Sync::read_credentials(['testmode' => 'yes', 'test_secret_key' => self::SK_TEST]));
        $this->assertNull(Trusteed_Stripe_Sync::read_credentials(['testmode' => 'no', 'secret_key' => self::SK_LIVE]));
    }

    public function test_b4_describe_con_sk_marca_el_motivo_y_no_expone_la_clave(): void
    {
        foreach ([['testmode' => 'yes', 'test_secret_key' => self::SK_TEST], ['testmode' => 'no', 'secret_key' => self::SK_LIVE]] as $settings) {
            $d = Trusteed_Stripe_Sync::describe($settings, true);
            $this->assertFalse($d['available']);
            $this->assertSame('secret_key_not_allowed', $d['rejected_reason']);
            $this->assertNull($d['last4']);
            $this->assertStringNotContainsString(self::SK_TEST, (string) json_encode($d));
            $this->assertStringNotContainsString(self::SK_LIVE, (string) json_encode($d));
        }
    }

    public function test_b4_describe_con_rk_o_sin_clave_no_trae_rejected_reason(): void
    {
        $this->assertArrayNotHasKey('rejected_reason', Trusteed_Stripe_Sync::describe(['testmode' => 'yes', 'test_secret_key' => self::TEST_KEY], false));
        $this->assertArrayNotHasKey('rejected_reason', Trusteed_Stripe_Sync::describe([], false));
    }

    public function test_b4_sync_nunca_envia_una_clave_sk_(): void
    {
        $calls = 0;
        $sync = new Trusteed_Stripe_Sync(
            static fn() => 'tok',
            'https://api.trusteed.xyz',
            static function () use (&$calls): array {
                $calls++;
                return ['status' => 200, 'body' => '{}'];
            }
        );
        $r = $sync->sync(['testmode' => 'no', 'secret_key' => self::SK_LIVE]);
        $this->assertFalse($r['ok']);
        $this->assertSame('no_stripe_key', $r['code']);
        $this->assertSame(0, $calls);
    }

    public function test_b4_lector_local_acepta_sk_y_rk_solo_para_verificar_pagos(): void
    {
        $this->assertSame(
            ['secret_key' => self::SK_LIVE, 'mode' => 'live'],
            Trusteed_Stripe_Sync::read_local_verification_credentials(['testmode' => 'no', 'secret_key' => self::SK_LIVE])
        );
        $this->assertSame(
            ['secret_key' => self::TEST_KEY, 'mode' => 'test'],
            Trusteed_Stripe_Sync::read_local_verification_credentials(['testmode' => 'yes', 'test_secret_key' => self::TEST_KEY])
        );
        // Mismo contrato de modo y formato que el lector del sync.
        $this->assertNull(Trusteed_Stripe_Sync::read_local_verification_credentials(['testmode' => 'yes', 'test_secret_key' => self::SK_LIVE]));
        $this->assertNull(Trusteed_Stripe_Sync::read_local_verification_credentials(['testmode' => 'yes', 'test_secret_key' => 'pk_' . 'test_' . 'AAAAAAAAAAAAAAAAAAAAAAAAAAAA']));
        $this->assertNull(Trusteed_Stripe_Sync::read_local_verification_credentials([]));
    }

    public function test_b4_el_verificador_local_usa_el_lector_local_y_el_sync_no(): void
    {
        $agent = (string) file_get_contents(__DIR__ . '/../../includes/class-agent-orders-endpoint.php');
        $this->assertStringContainsString('Trusteed_Stripe_Sync::read_local_verification_credentials(', $agent);
        $this->assertStringNotContainsString('Trusteed_Stripe_Sync::read_credentials(', $agent);
        // El lector local jamás alimenta lo que se envía a Trusteed.
        $routes = (string) file_get_contents(__DIR__ . '/../../includes/admin/class-stripe-sync-routes.php');
        $sync   = (string) file_get_contents(__DIR__ . '/../../includes/class-stripe-sync.php');
        $this->assertStringNotContainsString('read_local_verification_credentials', $routes);
        $this->assertStringNotContainsString('self::read_local_verification_credentials', $sync);
    }

    public function test_b4_con_sk_el_sync_no_envia_pero_el_verificador_local_si_verifica(): void
    {
        $settings = ['testmode' => 'no', 'secret_key' => self::SK_LIVE];
        $calls = 0;
        $sync = new Trusteed_Stripe_Sync(static fn() => 'tok', 'https://api.trusteed.xyz', static function () use (&$calls): array {
            $calls++;
            return ['status' => 200, 'body' => '{}'];
        });
        $this->assertSame('no_stripe_key', $sync->sync($settings)['code']);
        $this->assertSame(0, $calls);

        require_once __DIR__ . '/../../includes/class-payment-verifier.php';
        $got = [];
        $verifier = new Trusteed_Payment_Verifier(
            static function (string $url, array $args) use (&$got): array {
                $got[] = $args['headers']['Authorization'];
                return ['status' => 200, 'body' => '{"status":"succeeded","amount_received":100,"currency":"eur"}'];
            },
            static function () use ($settings): string {
                $c = Trusteed_Stripe_Sync::read_local_verification_credentials($settings);
                return null === $c ? '' : $c['secret_key'];
            },
            static fn(): ?array => null,
            static fn(string $ref, int $order_id): bool => false
        );
        $this->assertSame(['ok' => true, 'reason' => 'verified'], $verifier->verify('', 'pi_X', 100, 'EUR', 5));
        $this->assertSame(['Bearer ' . self::SK_LIVE], $got);
    }
}
