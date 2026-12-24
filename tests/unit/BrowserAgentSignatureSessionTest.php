<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-cart-bridge.php';
require_once __DIR__ . '/../../includes/class-cart-signals.php';
require_once __DIR__ . '/../../includes/class-classic-meta-persister.php';
require_once __DIR__ . '/../../includes/class-enforcement-api-client.php';
require_once __DIR__ . '/../../includes/class-offline-safety-valve-evaluator.php';
require_once __DIR__ . '/../../includes/class-agent-event-webhook.php';
require_once __DIR__ . '/../../includes/class-multi-add-handler.php';
require_once __DIR__ . '/../../includes/class-browser-agent-signature.php';
require_once __DIR__ . '/../../includes/class-checkout-enforcer.php';

/** Sesión del servidor simulada: datos en memoria, NO una cookie. */
final class Trusteed_Bas_Server_Session
{
    public array $data = [];
    public string $customer = 'cust-1';
    public bool $has = true;
    public function has_session(): bool { return $this->has; }
    public function set_customer_session_cookie($set): void { $this->has = true; }
    public function get(string $key) { return $this->data[$key] ?? null; }
    public function set(string $key, $value): void { $this->data[$key] = $value; }
    public function save_data(): void {}
    public function get_customer_id(): string { return $this->customer; }
}

final class Trusteed_Bas_S_Cart
{
    public function get_total($ctx = 'view') { return '50.00'; }
    public function get_cart(): array { return []; }
    public function get_cart_contents_count(): int { return 0; }
    public function get_applied_coupons(): array { return []; }
}

final class Trusteed_Bas_S_Request
{
    public function get_json_params(): array { return []; }
    public function get_param(string $key) { return null; }
}

final class Trusteed_Bas_S_Order
{
    public array $meta = [];
    public function get_id(): int { return 0; }
    public function get_currency(): string { return 'EUR'; }
    public function get_total() { return '50.00'; }
    public function get_items(): array { return []; }
    public function get_coupon_codes(): array { return []; }
    public function get_billing_country(): string { return ''; }
    public function get_shipping_country(): string { return ''; }
    public function get_payment_method(): string { return ''; }
    public function get_shipping_address_1(): string { return ''; }
    public function get_shipping_address_2(): string { return ''; }
    public function get_shipping_company(): string { return ''; }
    public function get_billing_company(): string { return ''; }
    public function get_meta(string $key, bool $single = true) { return $this->meta[$key] ?? ''; }
    public function update_meta_data(string $key, $value): void { $this->meta[$key] = $value; }
    public function delete_meta_data(string $key): void { unset($this->meta[$key]); }
    public function save_meta_data(): void {}
}

/** Atribución arrastrada por la sesión del servidor (2.5.15). */
final class BrowserAgentSignatureSessionTest extends TestCase
{
    private Trusteed_Bas_Server_Session $session;
    private object $client;
    private int $now = 1_800_000_000;
    private const KEEP = ['HTTP_SIGNATURE', 'HTTP_SIGNATURE_INPUT', 'HTTP_SIGNATURE_AGENT', 'HTTP_CONTENT_TYPE', 'HTTP_COOKIE', 'HTTP_X_TRUSTEED_BROWSER_AGENT_SIGNATURE', 'HTTP_X_TRUSTEED_ATTRIBUTION'];

    protected function setUp(): void
    {
        $this->session = new Trusteed_Bas_Server_Session();
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => $this->session, 'cart' => new Trusteed_Bas_S_Cart()];
        $GLOBALS['__amcp_wp_remote_post_calls']    = 0;
        $GLOBALS['__amcp_wp_remote_post_response'] = null;
        $this->client = new class('https://api.trusteed.test', 'inst', 'example-secret') extends Trusteed_Enforcement_Api_Client {
            public function evaluate(array $payload): Trusteed_Eval_Result
            {
                return new Trusteed_Eval_Result(Trusteed_Eval_Outcome::ALLOW, 'ok', 200);
            }
        };
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['REQUEST_URI']    = '/shop/';
        $_COOKIE = [];
        $_POST   = [];
        $_GET    = [];
        Stub_Captured_Hooks_Registry::$hooks = [];
    }

    protected function tearDown(): void
    {
        unset($GLOBALS['trusteed_test_wc']);
        $GLOBALS['__amcp_wp_remote_post_response'] = null;
        foreach (self::KEEP as $k) {
            unset($_SERVER[$k]);
        }
        $_COOKIE = [];
        $_POST   = [];
        $_GET    = [];
    }

    private function sign(string $agent = 'https://agent.example'): void
    {
        $_SERVER['HTTP_SIGNATURE_INPUT'] = 'sig1=("@method" "@authority" "@path" "content-type");created=1;keyid="k1";tag="web-bot-auth"';
        $_SERVER['HTTP_SIGNATURE']       = 'sig1=:YWJj:';
        $_SERVER['HTTP_SIGNATURE_AGENT'] = '"' . $agent . '"';
        $_SERVER['HTTP_CONTENT_TYPE']        = 'text/plain';
    }

    private function unsign(): void
    {
        foreach (['HTTP_SIGNATURE', 'HTTP_SIGNATURE_INPUT', 'HTTP_SIGNATURE_AGENT'] as $k) {
            unset($_SERVER[$k]);
        }
    }

    private function api(string $status, string $key = 'key-123'): void
    {
        $GLOBALS['__amcp_wp_remote_post_response'] = [
            'response' => ['code' => 200],
            'body'     => json_encode(['verificationStatus' => $status, 'provider' => 'openai', 'keyId' => $key]),
        ];
    }

    private function sig(string $mode = 'observe'): Trusteed_Browser_Agent_Signature
    {
        return new Trusteed_Browser_Agent_Signature(
            'https://api.trusteed.test/api', 'merchant-1', 'embed-secret', $mode, 'https://shop.example.com',
            fn(): int => $this->now
        );
    }

    /** Una petición de navegación firmada: nueva instancia (otra petición PHP). */
    private function navigate(string $status, string $mode = 'observe', string $key = 'key-123', string $agent = 'https://agent.example'): Trusteed_Browser_Agent_Signature
    {
        $this->sign($agent);
        $this->api($status, $key);
        $sig = $this->sig($mode);
        $sig->capture($_SERVER);
        $this->unsign();
        return $sig;
    }

    /** El pedido por Blocks en una petición SIN firma; devuelve la meta decodificada o null. */
    private function place_order(?Trusteed_Browser_Agent_Signature $sig = null, string $mode = 'observe'): ?array
    {
        $enforcer = new Trusteed_Checkout_Enforcer($this->client, 'merchant-1', 'inst', null, 'enforce', null, $sig ?? $this->sig($mode));
        $order    = new Trusteed_Bas_S_Order();
        $enforcer->enforce_rules_blocks($order, new Trusteed_Bas_S_Request());
        $raw = $order->meta[Trusteed_Browser_Agent_Signature::META_KEY] ?? null;
        return null === $raw ? null : json_decode($raw, true);
    }

    public function test_verified_navigation_is_saved_and_reused_on_unsigned_order(): void
    {
        $this->navigate('verified');
        self::assertSame(1, $GLOBALS['__amcp_wp_remote_post_calls']);
        $meta = $this->place_order();
        self::assertSame('verified', $meta['status']);
        self::assertSame('key-123', $meta['keyId']);
        self::assertSame('earlier_request_in_session', $meta['source']);
        self::assertSame(gmdate('Y-m-d\TH:i:s\Z', $this->now), $meta['verifiedAt']);
        self::assertSame(1, $GLOBALS['__amcp_wp_remote_post_calls'], 'el pedido no vuelve a llamar a la API');
    }

    public function test_signed_order_request_reports_order_request_source_without_verified_at(): void
    {
        $this->sign();
        $this->api('verified');
        $meta = $this->place_order();
        self::assertSame('order_request', $meta['source']);
        self::assertArrayNotHasKey('verifiedAt', $meta);
    }

    public function test_ttl_29_minutes_valid_31_minutes_not_and_expired_is_deleted(): void
    {
        $this->navigate('verified');
        $this->now += 29 * 60;
        self::assertSame('earlier_request_in_session', $this->place_order()['source']);
        $this->now += 2 * 60; // 31 min desde la verificación.
        self::assertNull($this->place_order());
        self::assertNull($this->session->get(Trusteed_Browser_Agent_Signature::SESSION_KEY));
    }

    public function test_other_session_does_not_get_the_attribution(): void
    {
        $this->navigate('verified');
        $data = $this->session->data;
        $other = new Trusteed_Bas_Server_Session();
        $other->customer = 'cust-2';
        $other->data = $data; // mismo contenido llegando a otro cliente: no vale.
        $GLOBALS['trusteed_test_wc']->session = $other;
        self::assertNull($this->place_order());
    }

    public function test_emptied_cart_drops_the_attribution(): void
    {
        $this->navigate('verified');
        $enforcer = new Trusteed_Checkout_Enforcer($this->client, 'merchant-1', 'inst', null, 'enforce', null, $this->sig());
        $enforcer->init();
        foreach (Stub_Captured_Hooks_Registry::$hooks['woocommerce_cart_emptied'] ?? [] as $cb) {
            $cb();
        }
        self::assertNull($this->place_order());
    }

    public function test_spoofed_navigation_deletes_saved_attribution(): void
    {
        $this->navigate('verified');
        $this->navigate('spoofed');
        self::assertNull($this->place_order());
    }

    public function test_spoofed_on_the_order_request_deletes_it_and_records_spoofed(): void
    {
        $this->navigate('verified');
        $this->sign();
        $this->api('spoofed');
        self::assertSame('spoofed', $this->place_order()['status']);
        $this->unsign();
        self::assertNull($this->place_order());
    }

    public function test_unverified_and_errors_neither_save_nor_delete(): void
    {
        $this->navigate('unverified');
        self::assertNull($this->place_order(), 'unverified no se promociona');
        $this->navigate('skipped');
        self::assertNull($this->place_order());
        $this->navigate('verified');
        $this->navigate('unverified');
        self::assertSame('verified', $this->place_order()['status'], 'unverified no borra');
        $this->sign();
        $GLOBALS['__amcp_wp_remote_post_response'] = new WP_Error('http_request_failed', 'timeout');
        $this->sig()->capture($_SERVER);
        $this->unsign();
        self::assertSame('verified', $this->place_order()['status'], 'error no borra');
    }

    public function test_other_verified_agent_replaces_the_previous_one(): void
    {
        $this->navigate('verified', 'observe', 'key-A', 'https://a.example');
        $this->navigate('verified', 'observe', 'key-B', 'https://b.example');
        self::assertSame('key-B', $this->place_order()['keyId']);
    }

    public function test_verification_limit_per_session_and_window(): void
    {
        $this->sign();
        $this->api('verified');
        for ($i = 0; $i < Trusteed_Browser_Agent_Signature::VERIFY_LIMIT + 5; $i++) {
            $_SERVER['HTTP_SIGNATURE'] = 'sig1=:YWJj' . $i . ':';
            $this->sig()->capture($_SERVER);
        }
        self::assertSame(Trusteed_Browser_Agent_Signature::VERIFY_LIMIT, $GLOBALS['__amcp_wp_remote_post_calls']);
        $this->now += Trusteed_Browser_Agent_Signature::VERIFY_WINDOW_SECONDS;
        $this->sig()->capture($_SERVER);
        self::assertSame(Trusteed_Browser_Agent_Signature::VERIFY_LIMIT + 1, $GLOBALS['__amcp_wp_remote_post_calls'], 'ventana nueva');
    }

    public function test_over_limit_keeps_what_was_saved(): void
    {
        $this->navigate('verified');
        $this->session->set(Trusteed_Browser_Agent_Signature::SESSION_BUDGET_KEY, ['start' => $this->now, 'count' => Trusteed_Browser_Agent_Signature::VERIFY_LIMIT]);
        $before = $GLOBALS['__amcp_wp_remote_post_calls'];
        $this->navigate('spoofed');
        self::assertSame($before, $GLOBALS['__amcp_wp_remote_post_calls']);
        self::assertSame('verified', $this->place_order()['status']);
    }

    public function test_requests_without_signature_headers_cost_nothing(): void
    {
        $this->sig()->capture($_SERVER);
        self::assertSame(0, $GLOBALS['__amcp_wp_remote_post_calls']);
        self::assertSame([], $this->session->data);
    }

    public function test_off_mode_saves_nothing_and_reuses_nothing(): void
    {
        $this->navigate('verified', 'off');
        self::assertSame(0, $GLOBALS['__amcp_wp_remote_post_calls']);
        self::assertSame([], $this->session->data);
        $this->navigate('verified');
        self::assertNull($this->place_order(null, 'off'), 'en off no se reutiliza lo que hubiera');
    }

    private function eval_payload(string $mode, bool $signed_status_spoofed = false): array
    {
        $client = new class('https://api.trusteed.test', 'inst', 'example-secret') extends Trusteed_Enforcement_Api_Client {
            public ?array $last = null;
            public function evaluate(array $payload): Trusteed_Eval_Result
            {
                $this->last = $payload;
                return new Trusteed_Eval_Result(Trusteed_Eval_Outcome::ALLOW, 'ok', 200);
            }
        };
        $enforcer = new Trusteed_Checkout_Enforcer($client, 'merchant-1', 'inst', null, 'enforce', null, $this->sig($mode));
        $order = new Trusteed_Bas_S_Order();
        $enforcer->enforce_rules_blocks($order, new Trusteed_Bas_S_Request());
        return ['payload' => $client->last, 'meta' => json_decode($order->meta[Trusteed_Browser_Agent_Signature::META_KEY] ?? 'null', true)];
    }

    public function test_enforce_uses_the_session_signature_as_agent_with_wba_identity(): void
    {
        $this->navigate('verified', 'enforce');
        $r = $this->eval_payload('enforce');
        self::assertSame('agentic_endpoint', $r['payload']['endpointClass']);
        self::assertSame('wba:https://agent.example#key-123', $r['payload']['agentId']);
        self::assertSame('earlier_request_in_session', $r['meta']['source']);
    }

    public function test_observe_keeps_human_classification_but_meta_has_source(): void
    {
        $this->navigate('verified');
        $r = $this->eval_payload('observe');
        self::assertArrayNotHasKey('endpointClass', $r['payload']);
        self::assertSame('earlier_request_in_session', $r['meta']['source']);
    }

    public function test_enforce_expired_session_signature_stays_human(): void
    {
        $this->navigate('verified', 'enforce');
        $this->now += 31 * 60;
        self::assertArrayNotHasKey('endpointClass', $this->eval_payload('enforce')['payload']);
    }

    public function test_enforce_spoofed_on_the_order_does_not_use_the_session(): void
    {
        $this->navigate('verified', 'enforce');
        $this->sign();
        $this->api('spoofed');
        $r = $this->eval_payload('enforce');
        self::assertSame('agentic_endpoint', $r['payload']['endpointClass']);
        self::assertNull($r['payload']['agentId']);
        self::assertSame('order_request', $r['meta']['source']);
    }

    public function test_enforce_unverified_on_the_order_uses_the_verified_session_so_provoking_it_gives_no_advantage(): void
    {
        $this->navigate('verified', 'enforce');
        $this->sign();
        $this->api('unverified');
        $r = $this->eval_payload('enforce');
        self::assertSame('agentic_endpoint', $r['payload']['endpointClass']);
        self::assertSame('wba:https://agent.example#key-123', $r['payload']['agentId']);
    }

    public function test_api_error_on_the_order_falls_back_to_the_session(): void
    {
        $this->navigate('verified', 'enforce');
        $this->sign();
        $GLOBALS['__amcp_wp_remote_post_response'] = new WP_Error('http_request_failed', 'timeout');
        $r = $this->eval_payload('enforce');
        self::assertSame('wba:https://agent.example#key-123', $r['payload']['agentId']);
        self::assertSame('earlier_request_in_session', $r['meta']['source']);
        // Sin nada guardado, el error se anota como hasta ahora.
        $this->session->data = [];
        $r = $this->eval_payload('enforce');
        self::assertSame('error', $r['meta']['status']);
        self::assertSame('order_request', $r['meta']['source']);
    }

    public function test_navigation_without_a_prior_session_makes_zero_api_calls(): void
    {
        $this->session->has = false;
        $this->navigate('verified');
        self::assertSame(0, $GLOBALS['__amcp_wp_remote_post_calls']);
        self::assertSame([], $this->session->data);
    }

    public function test_the_client_cannot_forge_the_attribution(): void
    {
        $fake = json_encode(['status' => 'verified', 'provider' => 'openai', 'keyId' => 'evil', 'agentId' => 'wba:https://evil#evil', 'verified_at' => $this->now, 'customer' => 'cust-1', 'source' => 'earlier_request_in_session']);
        $_COOKIE[Trusteed_Browser_Agent_Signature::SESSION_KEY]     = $fake;
        $_COOKIE[Trusteed_Browser_Agent_Signature::META_KEY]        = $fake;
        $_COOKIE['wp_trusteed_bas_verified']                        = $fake;
        $_SERVER['HTTP_X_TRUSTEED_BROWSER_AGENT_SIGNATURE']         = $fake;
        $_SERVER['HTTP_X_TRUSTEED_ATTRIBUTION']                     = $fake;
        $_SERVER['HTTP_COOKIE']                                     = Trusteed_Browser_Agent_Signature::SESSION_KEY . '=' . rawurlencode($fake);
        $_POST[Trusteed_Browser_Agent_Signature::META_KEY]          = $fake;
        $_POST[Trusteed_Browser_Agent_Signature::SESSION_KEY]       = $fake;
        $_GET[Trusteed_Browser_Agent_Signature::SESSION_KEY]        = $fake;
        $_GET['trusteed_browser_agent_signature']                   = $fake;
        self::assertNull($this->place_order());
        self::assertNull($this->place_order(null, 'enforce'));
        self::assertSame(0, $GLOBALS['__amcp_wp_remote_post_calls']);
    }

    public function test_attribution_only_comes_from_a_verified_api_answer(): void
    {
        $this->navigate('verified');
        self::assertSame(1, $GLOBALS['__amcp_wp_remote_post_calls']);
        self::assertSame('earlier_request_in_session', $this->place_order()['source']);
    }

    public function test_enforcer_registers_navigation_and_cart_emptied_hooks(): void
    {
        $enforcer = new Trusteed_Checkout_Enforcer($this->client, 'merchant-1', 'inst', null, 'enforce', null, $this->sig());
        $enforcer->init();
        self::assertNotEmpty(Stub_Captured_Hooks_Registry::$hooks['woocommerce_cart_emptied'] ?? []);
        self::assertGreaterThanOrEqual(2, count(Stub_Captured_Hooks_Registry::$hooks['template_redirect'] ?? []));
    }
}
