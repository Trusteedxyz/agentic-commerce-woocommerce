<?php

declare(strict_types=1);

/**
 * Opción A: el reporte firmado de capacidades lleva `networkToolsEnabled` y
 * `sentAt`, sale al guardar los ajustes del puente WebMCP y un `cartAttributes`
 * vacío viaja como `{}`.
 *
 * El «puente activo» se detecta por los símbolos que define el plugin del puente
 * (constante y función): no se pueden «des-definir», así que los casos con puente
 * activo corren en un proceso aparte y los de puente inactivo en el principal.
 */

use PHPUnit\Framework\Attributes\PreserveGlobalState;
use PHPUnit\Framework\Attributes\RunInSeparateProcess;
use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-trusteed-options.php';
require_once __DIR__ . '/../../includes/class-crypto-helper.php';
require_once __DIR__ . '/../../includes/class-capabilities-reporter.php';
require_once __DIR__ . '/../../includes/class-enforcement-api-client.php';

/** Almacén que revienta al escribir: simula un fallo inesperado dentro del guardado. */
final class Throwing_Transient_Store implements ArrayAccess
{
    public function offsetExists(mixed $offset): bool { return false; }
    public function offsetGet(mixed $offset): mixed { return null; }
    public function offsetSet(mixed $offset, mixed $value): void { throw new \RuntimeException('store boom'); }
    public function offsetUnset(mixed $offset): void {}
}

final class CapabilitiesReporterNetworkToolsTest extends TestCase
{
    private const OPT         = 'agenticmcp_webmcp_bridge_options';
    private const SECRET      = 'plain-secret';
    private const UPDATE_HOOK = 'update_option_agenticmcp_webmcp_bridge_options';
    private const ADD_HOOK    = 'add_option_agenticmcp_webmcp_bridge_options';

    protected function setUp(): void
    {
        $GLOBALS['__amcp_options_store'] = [];
        $GLOBALS['__amcp_wp_remote_post_calls'] = 0;
        $GLOBALS['__amcp_wp_remote_post_last_args'] = null;
        $GLOBALS['__amcp_transients_store'] = [];
        $GLOBALS['__amcp_transient_expiry'] = [];
        $GLOBALS['__amcp_transient_ttls'] = [];
        unset($GLOBALS['__amcp_wp_remote_post_response'], $GLOBALS['__amcp_wp_remote_post_throw'], $GLOBALS['__amcp_clock']);
        Stub_Captured_Hooks_Registry::$hooks = [];
        Stub_Captured_Hooks_Registry::$accepted_args = [];
        Stub_WC_Logger::$mode = 'null'; // los fallos esperados no deben escribir en stderr (los procesos hijo lo toman por error)
        $GLOBALS['__amcp_options_store']['trusteed_merchant_id'] = '11111111-1111-4111-8111-111111111111';
        $GLOBALS['__amcp_options_store']['trusteed_enforcement_installation_id'] = '22222222-2222-4222-8222-222222222222';
        $GLOBALS['__amcp_options_store']['trusteed_enforcement_hmac_secret'] = self::SECRET;
        $GLOBALS['__amcp_options_store']['trusteed_api_base_url'] = 'https://api.trusteed.xyz';
    }

    protected function tearDown(): void
    {
        unset($GLOBALS['__amcp_wp_remote_post_throw'], $GLOBALS['__amcp_clock']);
        $GLOBALS['__amcp_transients_store'] = [];
        Stub_WC_Logger::$mode = 'ok';
    }

    /** Simula el plugin del puente cargado (constante y función, como en agenticmcpstores-webmcp-bridge.php). */
    private static function load_bridge(): void
    {
        if (!defined('AGENTICMCP_WEBMCP_BRIDGE_OPT')) {
            define('AGENTICMCP_WEBMCP_BRIDGE_OPT', self::OPT);
        }
        if (!function_exists('agenticmcp_webmcp_bridge_get_options')) {
            function agenticmcp_webmcp_bridge_get_options() { return array(); }
        }
    }

    /** @return array<string,mixed> */
    private function sent_body(): array
    {
        $this->assertNotNull($GLOBALS['__amcp_wp_remote_post_last_args']);
        return json_decode($GLOBALS['__amcp_wp_remote_post_last_args']['body'], true);
    }

    // ── networkToolsEnabled ─────────────────────────────────────────────────

    /** @return iterable<string,array{0:mixed}> */
    public static function optionValues(): iterable
    {
        yield 'ausente' => [null];
        yield 'cadena' => ['1'];
        yield 'int 1' => [1];
        yield 'true' => [true];
        yield 'array vacio' => [[]];
        yield 'network_tools 0' => [['network_tools' => '0']];
        yield 'network_tools int 1' => [['network_tools' => 1]];
        yield 'network_tools true' => [['network_tools' => true]];
        yield 'network_tools yes' => [['network_tools' => 'yes']];
        yield 'network_tools espacio' => [['network_tools' => ' 1']];
        yield 'network_tools array' => [['network_tools' => ['1']]];
        yield 'network_tools 1' => [['network_tools' => '1']];
    }

    private function set_option(mixed $value): void
    {
        if (null === $value) {
            unset($GLOBALS['__amcp_options_store'][self::OPT]);
            return;
        }
        $GLOBALS['__amcp_options_store'][self::OPT] = $value;
    }

    /** @dataProvider optionValues */
    #[\PHPUnit\Framework\Attributes\DataProvider('optionValues')]
    public function test_with_the_bridge_inactive_the_flag_is_always_false_even_if_the_option_says_1(mixed $value): void
    {
        $this->assertFalse(function_exists('agenticmcp_webmcp_bridge_get_options'), 'el proceso principal no debe tener el puente');
        $this->set_option($value);
        $this->assertFalse(Trusteed_Capabilities_Reporter::network_tools_enabled());
        $this->assertTrue(Trusteed_Capabilities_Reporter::report_now());
        $this->assertFalse($this->sent_body()['networkToolsEnabled']);
    }

    #[RunInSeparateProcess]
    #[PreserveGlobalState(false)]
    public function test_with_the_bridge_active_only_the_exact_string_1_inside_an_array_is_true(): void
    {
        self::load_bridge();
        foreach (self::optionValues() as $label => [$value]) {
            $this->set_option($value);
            $expected = 'network_tools 1' === $label;
            $this->assertSame($expected, Trusteed_Capabilities_Reporter::network_tools_enabled(), $label);
        }
    }

    #[RunInSeparateProcess]
    #[PreserveGlobalState(false)]
    public function test_the_body_carries_the_flag_as_a_json_boolean_when_bridge_active_and_option_on(): void
    {
        self::load_bridge();
        $this->set_option(['network_tools' => '1']);
        $this->assertTrue(Trusteed_Capabilities_Reporter::report_now());
        $raw = $GLOBALS['__amcp_wp_remote_post_last_args']['body'];
        $this->assertStringContainsString('"networkToolsEnabled":true', $raw);
        $this->assertTrue($this->sent_body()['networkToolsEnabled']);
    }

    #[RunInSeparateProcess]
    #[PreserveGlobalState(false)]
    public function test_the_constant_alone_counts_as_bridge_active(): void
    {
        define('AGENTICMCP_WEBMCP_BRIDGE_OPT', self::OPT);
        $this->set_option(['network_tools' => '1']);
        $this->assertTrue(Trusteed_Capabilities_Reporter::network_tools_enabled());
    }

    #[RunInSeparateProcess]
    #[PreserveGlobalState(false)]
    public function test_the_function_alone_counts_as_bridge_active(): void
    {
        function agenticmcp_webmcp_bridge_get_options() { return array(); }
        $this->set_option(['network_tools' => '1']);
        $this->assertTrue(Trusteed_Capabilities_Reporter::network_tools_enabled());
    }

    // ── cuerpo firmado ──────────────────────────────────────────────────────

    public function test_the_body_has_exactly_the_keys_the_strict_server_schema_accepts(): void
    {
        Trusteed_Capabilities_Reporter::report_now();
        $keys = array_keys($this->sent_body());
        sort($keys);
        $this->assertSame(
            ['agentOrdersEnabled', 'installationId', 'merchantId', 'networkToolsEnabled', 'platform', 'pluginVersion', 'sentAt', 'signalsProvided', 'signature'],
            $keys
        );
    }

    public function test_sent_at_is_utc_iso8601_with_z_and_current(): void
    {
        Trusteed_Capabilities_Reporter::report_now();
        $sent_at = $this->sent_body()['sentAt'];
        $this->assertMatchesRegularExpression('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/', $sent_at);
        $this->assertLessThan(10, abs(strtotime($sent_at) - time()));
    }

    public function test_the_signature_covers_sent_at_and_the_flag(): void
    {
        Trusteed_Capabilities_Reporter::report_now();
        $body = $this->sent_body();
        $signature = $body['signature'];
        unset($body['signature']);
        $this->assertSame($signature, Trusteed_Capabilities_Reporter::sign($body, self::SECRET));
        foreach (['sentAt' => '2026-01-01T00:00:00Z', 'networkToolsEnabled' => true] as $field => $other) {
            $tampered = $body;
            $tampered[$field] = $other;
            $this->assertNotSame($signature, Trusteed_Capabilities_Reporter::sign($tampered, self::SECRET), $field);
        }
        // Y la firma enviada se recomputa de forma independiente sobre el canónico.
        $sorted = $body;
        ksort($sorted, SORT_STRING);
        $this->assertSame(hash_hmac('sha256', json_encode($sorted, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), self::SECRET), $signature);
    }

    /**
     * Vector cruzado con `canonicalizeJSON` de packages/shared (Node): mismo canónico, mismo HMAC.
     */
    public function test_the_signature_matches_the_node_canonical_vector(): void
    {
        $body = array(
            'installationId'      => '22222222-2222-4222-8222-222222222222',
            'merchantId'          => '11111111-1111-4111-8111-111111111111',
            'platform'            => 'WOOCOMMERCE',
            'pluginVersion'       => '2.5.22',
            'signalsProvided'     => array('cartAttr._lowest_stock', 'cartAttr._b2b_order'),
            'agentOrdersEnabled'  => false,
            'networkToolsEnabled' => true,
            'sentAt'              => '2026-12-19T10:00:00Z',
        );
        $this->assertSame('55c3b933f5066b8db44a82e9970e85809bd75a80180ffcb798ee9e47c2bf732a', Trusteed_Capabilities_Reporter::sign($body, self::SECRET));
    }

    // ── huella ──────────────────────────────────────────────────────────────

    #[RunInSeparateProcess]
    #[PreserveGlobalState(false)]
    public function test_the_fingerprint_changes_with_the_flag_and_maybe_report_resends(): void
    {
        self::load_bridge();
        $this->set_option(['network_tools' => '0']);
        $off = Trusteed_Capabilities_Reporter::fingerprint('2.5.22');
        $this->set_option(['network_tools' => '1']);
        $on = Trusteed_Capabilities_Reporter::fingerprint('2.5.22');
        $this->assertNotSame($off, $on);

        $this->set_option(['network_tools' => '0']);
        Trusteed_Capabilities_Reporter::maybe_report();
        Trusteed_Capabilities_Reporter::maybe_report();
        $this->assertSame(1, $GLOBALS['__amcp_wp_remote_post_calls']);
        $this->set_option(['network_tools' => '1']);
        Trusteed_Capabilities_Reporter::maybe_report();
        $this->assertSame(2, $GLOBALS['__amcp_wp_remote_post_calls']);
    }

    // ── envío inmediato al guardar los ajustes del puente ───────────────────

    private function fire(string $hook, array $args): void
    {
        foreach (Stub_Captured_Hooks_Registry::$hooks[$hook] ?? [] as $cb) {
            $cb(...array_slice($args, 0, Stub_Captured_Hooks_Registry::$accepted_args[$hook]));
        }
    }

    public function test_register_hooks_both_option_actions_with_the_right_argument_counts(): void
    {
        Trusteed_Capabilities_Reporter::register();
        $this->assertNotEmpty(Stub_Captured_Hooks_Registry::$hooks[self::UPDATE_HOOK] ?? []);
        $this->assertNotEmpty(Stub_Captured_Hooks_Registry::$hooks[self::ADD_HOOK] ?? []);
        $this->assertSame(3, Stub_Captured_Hooks_Registry::$accepted_args[self::UPDATE_HOOK]);
        $this->assertSame(2, Stub_Captured_Hooks_Registry::$accepted_args[self::ADD_HOOK]);
    }

    #[RunInSeparateProcess]
    #[PreserveGlobalState(false)]
    public function test_saving_the_bridge_options_reports_immediately_only_when_the_effective_state_changes(): void
    {
        self::load_bridge();
        Trusteed_Capabilities_Reporter::register();
        $off = ['network_tools' => '0', 'store_slug' => 'a'];
        $on = ['network_tools' => '1', 'store_slug' => 'a'];

        // update: 0 -> 1 envía; 1 -> 1 (otra opción cambia) no; 1 -> 0 envía.
        $this->set_option($on);
        $this->fire(self::UPDATE_HOOK, [$off, $on, self::OPT]);
        $this->assertSame(1, $GLOBALS['__amcp_wp_remote_post_calls']);
        $this->assertTrue($this->sent_body()['networkToolsEnabled']);

        $this->fire(self::UPDATE_HOOK, [$on, array_merge($on, ['store_slug' => 'b']), self::OPT]);
        $this->assertSame(1, $GLOBALS['__amcp_wp_remote_post_calls']);

        $this->set_option($off);
        $this->fire(self::UPDATE_HOOK, [$on, $off, self::OPT]);
        $this->assertSame(2, $GLOBALS['__amcp_wp_remote_post_calls']);
        $this->assertFalse($this->sent_body()['networkToolsEnabled']);

        // add: la opción nace apagada -> nada; nace encendida -> envía.
        $this->fire(self::ADD_HOOK, [self::OPT, $off]);
        $this->assertSame(2, $GLOBALS['__amcp_wp_remote_post_calls']);
        $this->set_option($on);
        $this->fire(self::ADD_HOOK, [self::OPT, $on]);
        $this->assertSame(3, $GLOBALS['__amcp_wp_remote_post_calls']);
    }

    #[RunInSeparateProcess]
    #[PreserveGlobalState(false)]
    public function test_a_throwing_transport_never_breaks_the_settings_save(): void
    {
        self::load_bridge();
        Trusteed_Capabilities_Reporter::register();
        $this->set_option(['network_tools' => '1']);
        $GLOBALS['__amcp_wp_remote_post_throw'] = true;
        $this->fire(self::UPDATE_HOOK, [['network_tools' => '0'], ['network_tools' => '1'], self::OPT]);
        $this->fire(self::ADD_HOOK, [self::OPT, ['network_tools' => '1']]);
        $this->assertSame(2, $GLOBALS['__amcp_wp_remote_post_calls']);
    }

    #[RunInSeparateProcess]
    #[PreserveGlobalState(false)]
    public function test_an_unexpected_failure_inside_the_save_hook_is_swallowed(): void
    {
        self::load_bridge();
        Trusteed_Capabilities_Reporter::register();
        $this->set_option(['network_tools' => '1']);
        $GLOBALS['__amcp_wp_remote_post_response'] = ['response' => ['code' => 500], 'body' => '{}'];
        $GLOBALS['__amcp_transients_store'] = new Throwing_Transient_Store(); // el reintento (set_transient) revienta
        $this->fire(self::UPDATE_HOOK, [['network_tools' => '0'], ['network_tools' => '1'], self::OPT]);
        $this->assertSame(1, $GLOBALS['__amcp_wp_remote_post_calls']);
    }

    #[RunInSeparateProcess]
    #[PreserveGlobalState(false)]
    public function test_a_failed_save_report_is_retried_by_init_after_one_hour_not_before(): void
    {
        self::load_bridge();
        Trusteed_Capabilities_Reporter::register();
        $this->set_option(['network_tools' => '1']);
        $GLOBALS['__amcp_clock'] = 1000000;
        $GLOBALS['__amcp_wp_remote_post_response'] = ['response' => ['code' => 500], 'body' => '{}'];
        $this->fire(self::UPDATE_HOOK, [['network_tools' => '0'], ['network_tools' => '1'], self::OPT]);
        $this->assertSame(1, $GLOBALS['__amcp_wp_remote_post_calls']);
        $this->assertSame(3600, $GLOBALS['__amcp_transient_ttls'][Trusteed_Capabilities_Reporter::TRANSIENT_BACKOFF]);

        unset($GLOBALS['__amcp_wp_remote_post_response']);
        Trusteed_Capabilities_Reporter::maybe_report(); // dentro de la hora: espera
        $this->assertSame(1, $GLOBALS['__amcp_wp_remote_post_calls']);
        $GLOBALS['__amcp_clock'] = 1000000 + 3601;
        Trusteed_Capabilities_Reporter::maybe_report(); // pasada la hora: reintenta y llega
        $this->assertSame(2, $GLOBALS['__amcp_wp_remote_post_calls']);
        $this->assertTrue($this->sent_body()['networkToolsEnabled']);
    }

    // ── D-3: cartAttributes vacío viaja como {} ─────────────────────────────

    private function evaluate_raw_body(array $order_context): string
    {
        $client = new Trusteed_Enforcement_Api_Client('https://api.trusteed.xyz', '22222222-2222-4222-8222-222222222222', self::SECRET);
        $client->evaluate(array('merchantId' => 'm', 'orderContext' => $order_context));
        return $GLOBALS['__amcp_wp_remote_post_last_args']['body'];
    }

    public function test_an_empty_cart_attributes_is_sent_as_an_object_not_a_list(): void
    {
        $raw = $this->evaluate_raw_body(array('cartTotalCents' => 100, 'cartAttributes' => array()));
        $this->assertStringContainsString('"cartAttributes":{}', $raw);
        $this->assertStringNotContainsString('"cartAttributes":[]', $raw);
    }

    public function test_a_filled_cart_attributes_and_an_absent_one_are_unchanged(): void
    {
        $raw = $this->evaluate_raw_body(array('cartAttributes' => array('_b2b_order' => 'true')));
        $this->assertStringContainsString('"cartAttributes":{"_b2b_order":"true"}', $raw);
        $raw = $this->evaluate_raw_body(array('cartTotalCents' => 100));
        $this->assertStringNotContainsString('cartAttributes', $raw);
    }
}
