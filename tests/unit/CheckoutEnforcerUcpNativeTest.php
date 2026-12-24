<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-cart-bridge.php';
require_once __DIR__ . '/../../includes/class-cart-signals.php';
require_once __DIR__ . '/../../includes/class-enforcement-api-client.php';
require_once __DIR__ . '/../../includes/class-offline-safety-valve-evaluator.php';
require_once __DIR__ . '/../../includes/class-agent-event-webhook.php';
require_once __DIR__ . '/../../includes/class-classic-meta-persister.php';
require_once __DIR__ . '/../../includes/class-checkout-enforcer.php';
require_once __DIR__ . '/../../includes/class-r043-hitl-gate.php';

if (!function_exists('did_action')) {
    function did_action(string $hook): int
    {
        return (int) ($GLOBALS['__amcp_did_action'][$hook] ?? 0);
    }
}

if (!class_exists('Trusteed_Ucp_Test_Session')) {
    final class Trusteed_Ucp_Test_Session
    {
        public array $data = [];
        public function get(string $key) { return $this->data[$key] ?? null; }
        public function set(string $key, $value): void { $this->data[$key] = $value; }
        public function save_data(): void {}
    }

    /** WP_Error del stub + add()/codes, que el real sí tiene. */
    final class Trusteed_Ucp_Test_Errors extends WP_Error
    {
        /** @var array<string,string> */
        public array $added = [];
        public function add($code, $message = '', $data = ''): void { $this->added[(string) $code] = (string) $message; }
    }

    final class Trusteed_Ucp_Test_Order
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
        public function save_meta_data(): void {}
    }

    final class Trusteed_Ucp_Test_Cart
    {
        public int $id = 0;
        public function get_total($ctx = 'view') { return '50.00'; }
        public function get_cart(): array { return []; }
        public function get_cart_contents_count(): int { return 0; }
        public function get_applied_coupons(): array { return []; }
    }
}

/**
 * WooCommerce >= 11.4 (UCP nativo): `complete` no dispara woocommerce_checkout_process ni
 * ..._update_order_from_request; sí woocommerce_checkout_validate_order_before_payment.
 */
final class CheckoutEnforcerUcpNativeTest extends TestCase
{
    private const HOOK = 'woocommerce_checkout_validate_order_before_payment';

    private Trusteed_Ucp_Test_Session $session;

    protected function setUp(): void
    {
        $this->session = new Trusteed_Ucp_Test_Session();
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => $this->session, 'cart' => new Trusteed_Ucp_Test_Cart()];
        $GLOBALS['__amcp_did_action'] = [];
        Stub_Captured_Hooks_Registry::$hooks = [];
        $_GET = [];
        $this->route('/wc/ucp/v1/checkout-sessions/abc/complete');
    }

    private function route(?string $route): void
    {
        unset($GLOBALS['wp']);
        if (null !== $route) {
            $GLOBALS['wp'] = (object) ['query_vars' => ['rest_route' => $route]];
        }
    }

    protected function tearDown(): void
    {
        unset($GLOBALS['trusteed_test_wc'], $GLOBALS['__amcp_did_action'], $GLOBALS['wp']);
        Stub_Captured_Hooks_Registry::$hooks = [];
    }

    private static function client(string $outcome, ?array $hitl = null): object
    {
        return new class('https://api.trusteed.test', 'inst', 'example-secret', new Trusteed_Eval_Result($outcome, 'ok', 200, $hitl)) extends Trusteed_Enforcement_Api_Client {
            public int $calls = 0;
            public array $payloads = [];
            public function __construct(string $a, string $b, string $c, private Trusteed_Eval_Result $eval)
            {
                parent::__construct($a, $b, $c);
            }
            public function evaluate(array $payload): Trusteed_Eval_Result
            {
                $this->calls++;
                $this->payloads[] = $payload;
                return $this->eval;
            }
        };
    }

    private function enforcer(object $client): Trusteed_Checkout_Enforcer
    {
        return new Trusteed_Checkout_Enforcer($client, 'merchant-ucp', 'inst', null, 'enforce', null);
    }

    public function test_native_ucp_sends_caller_surface_program_only_at_top_level(): void
    {
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), new Trusteed_Ucp_Test_Errors());
        self::assertSame('program_only', $client->payloads[0]['callerSurface'] ?? null);
        self::assertArrayHasKey('platform', $client->payloads[0]);
    }

    public function test_caller_surface_is_sent_only_when_the_rest_request_is_native_ucp(): void
    {
        foreach (['/wc/store/v1/checkout' => false, '/otra/extension/v1/x' => false, '' => false, '/wc/ucp/v1/checkout-sessions/abc/complete' => true] as $route => $esperado) {
            $this->route($route);
            $client = self::client(Trusteed_Eval_Outcome::ALLOW);
            $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), new Trusteed_Ucp_Test_Errors());
            self::assertSame($esperado, array_key_exists('callerSurface', $client->payloads[0]), $route);
        }
        $this->route(null); // sin petición REST (otra extensión lanza el gancho desde una página normal)
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), new Trusteed_Ucp_Test_Errors());
        self::assertArrayNotHasKey('callerSurface', $client->payloads[0]);
    }

    public function test_a_native_ucp_order_is_sealed_without_the_payment_method_so_the_buyer_can_choose_another(): void
    {
        $order  = new Trusteed_Ucp_Test_Order();
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $enforcer = $this->enforcer($client);
        $enforcer->enforce_rules_ucp_native($order, new Trusteed_Ucp_Test_Errors());
        self::assertSame('no_method', $order->meta[Trusteed_Order_Fingerprint::META_SCOPE] ?? null);
        self::assertSame('1', $order->meta[Trusteed_Order_Fingerprint::META_AGENTIC] ?? null);
        $enforcer->stamp_fingerprint_order($order);
        self::assertSame('no_method', $order->meta[Trusteed_Order_Fingerprint::META_SCOPE], 'el sellado posterior tampoco cuenta el metodo');
        $_POST['payment_method'] = 'stripe';
        $pay = self::client(Trusteed_Eval_Outcome::BLOCK);
        $this->enforcer($pay)->enforce_order_pay($order);
        unset($_POST['payment_method']);
        self::assertSame([], $pay->payloads, 'otro metodo de pago no vuelve a evaluar');
    }

    public function test_caller_surface_is_not_kept_for_the_next_evaluation(): void
    {
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $enforcer = $this->enforcer($client);
        $enforcer->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), new Trusteed_Ucp_Test_Errors());
        $enforcer->evaluate_order_for_agent_api(new Trusteed_Ucp_Test_Order(), null);
        $enforcer->enforce_rules_blocks(new Trusteed_Ucp_Test_Order(), null);
        self::assertCount(3, $client->payloads);
        self::assertArrayNotHasKey('callerSurface', $client->payloads[1], 'API de pedidos de Trusteed');
        self::assertArrayNotHasKey('callerSurface', $client->payloads[2], 'checkout de bloques');
    }

    public function test_caller_surface_is_not_sent_in_classic_checkout_nor_in_order_pay(): void
    {
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $enforcer = $this->enforcer($client);
        $enforcer->enforce_rules_classic();
        $order = new Trusteed_Ucp_Test_Order();
        $order->meta[Trusteed_Order_Fingerprint::META_FINGERPRINT] = 'otra';
        $order->meta[Trusteed_Order_Fingerprint::META_ORDER_ID]    = '0';
        $order->meta[Trusteed_Order_Fingerprint::META_AGENTIC]     = '1';
        $enforcer->enforce_order_pay($order);
        self::assertNotEmpty($client->payloads);
        foreach ($client->payloads as $payload) {
            self::assertArrayNotHasKey('callerSurface', $payload);
        }
    }

    public function test_hook_is_registered_in_init_with_priority_10_and_two_args(): void
    {
        $source = (string) file_get_contents(__DIR__ . '/../../includes/class-checkout-enforcer.php');
        self::assertMatchesRegularExpression(
            "/add_action\\(\\s*'" . self::HOOK . "',\\s*array\\(\\s*\\\$this,\\s*'enforce_rules_ucp_native'\\s*\\),\\s*10,\\s*2\\s*\\)/",
            $source
        );
        $enforcer = $this->enforcer(self::client(Trusteed_Eval_Outcome::ALLOW));
        $enforcer->init();
        $callbacks = Stub_Captured_Hooks_Registry::$hooks[self::HOOK] ?? [];
        self::assertCount(1, $callbacks);
        self::assertSame([$enforcer, 'enforce_rules_ucp_native'], $callbacks[0]);
    }

    public function test_rule_block_adds_the_blocked_error(): void
    {
        $client = self::client(Trusteed_Eval_Outcome::BLOCK);
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(1, $client->calls);
        self::assertSame(['trusteed_agent_blocked'], array_keys($errors->added));
        self::assertStringContainsString('did not pass', $errors->added['trusteed_agent_blocked']);
    }

    private const HITL_PAYLOAD = ['rule_code' => 'trusteed:R043', 'reason' => 'needs approval', 'evaluation_id' => 'ev-1'];

    public function test_allow_with_pending_approval_leaves_the_order_unpayable(): void
    {
        // El servidor pide aprobación (BLOCK + payload): run_evaluation lo anota y devuelve ALLOW.
        $client = self::client(Trusteed_Eval_Outcome::BLOCK, self::HITL_PAYLOAD);
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(['trusteed_hitl_required'], array_keys($errors->added));
        self::assertStringContainsString('We could not complete your order right now', $errors->added['trusteed_hitl_required']);
    }

    public function test_allow_without_parked_approval_passes_as_before(): void
    {
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::ALLOW))->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame([], $errors->added);
    }

    public function test_plain_block_keeps_its_own_code_and_does_not_report_approval(): void
    {
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::BLOCK))->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(['trusteed_agent_blocked'], array_keys($errors->added));
    }

    public function test_store_api_path_is_untouched_even_if_the_server_would_ask_for_approval(): void
    {
        $GLOBALS['__amcp_did_action']['woocommerce_store_api_checkout_update_order_from_request'] = 1;
        $client = self::client(Trusteed_Eval_Outcome::BLOCK, self::HITL_PAYLOAD);
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(0, $client->calls);
        self::assertSame([], $errors->added);
    }

    public function test_approval_asked_by_this_evaluation_blocks_even_without_a_session(): void
    {
        // Sin sesión de WooCommerce la aprobación se frena igual: se lee la propiedad, no la sesión.
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => null, 'cart' => new Trusteed_Ucp_Test_Cart()];
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::BLOCK, self::HITL_PAYLOAD))->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(['trusteed_hitl_required'], array_keys($errors->added));
    }

    public function test_approval_asked_earlier_by_the_same_instance_does_not_leak_into_a_clean_allow(): void
    {
        $client   = self::client(Trusteed_Eval_Outcome::BLOCK, self::HITL_PAYLOAD);
        $enforcer = $this->enforcer($client);
        // 1.ª evaluación (Store API): el servidor pide aprobación y la compra se rechaza antes de cobrarse.
        try {
            $enforcer->enforce_rules_blocks(new Trusteed_Ucp_Test_Order(), null);
            self::fail('la aprobación pendiente debía rechazar la compra');
        } catch (\Exception $e) {
            self::assertStringContainsString('We could not complete your order right now', $e->getMessage());
        }
        // 2.ª evaluación, misma instancia, ahora ALLOW limpio por UCP: no hereda la aprobación de la anterior.
        (new ReflectionProperty($client, 'eval'))->setValue($client, new Trusteed_Eval_Result(Trusteed_Eval_Outcome::ALLOW, 'ok', 200));
        $errors = new Trusteed_Ucp_Test_Errors();
        $enforcer->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame([], $errors->added);
    }

    public function test_evaluator_exception_fails_closed(): void
    {
        $client = new class('https://api.trusteed.test', 'inst', 'example-secret') extends Trusteed_Enforcement_Api_Client {
            public function evaluate(array $payload): Trusteed_Eval_Result
            {
                throw new RuntimeException('boom');
            }
        };
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(['trusteed_agent_unverifiable'], array_keys($errors->added));
    }

    public function test_outage_for_an_agent_adds_the_unverifiable_error(): void
    {
        $client = self::client(Trusteed_Eval_Outcome::INDETERMINATE);
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(['trusteed_agent_unverifiable'], array_keys($errors->added));
        self::assertStringContainsString('could not be verified', $errors->added['trusteed_agent_unverifiable']);
    }

    public function test_empty_session_is_evaluated_as_an_agent_payload(): void
    {
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), new Trusteed_Ucp_Test_Errors());
        self::assertSame(1, $client->calls);
        self::assertSame('agentic_endpoint', $client->payloads[0]['endpointClass'] ?? null);
        self::assertNull($client->payloads[0]['agentId']);
    }

    public function test_force_agentic_does_not_leak_to_the_next_evaluation(): void
    {
        $client   = self::client(Trusteed_Eval_Outcome::ALLOW);
        $enforcer = $this->enforcer($client);
        $enforcer->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), new Trusteed_Ucp_Test_Errors());
        $enforcer->enforce_rules_blocks(new Trusteed_Ucp_Test_Order(), null);
        self::assertArrayNotHasKey('endpointClass', $client->payloads[1]);
    }

    public function test_allow_adds_no_error_and_stamps_the_channel_like_the_blocks_branch(): void
    {
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN, '1');
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_CHANNEL, 'webmcp');
        $errors = new Trusteed_Ucp_Test_Errors();
        $ucp    = new Trusteed_Ucp_Test_Order();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::ALLOW))->enforce_rules_ucp_native($ucp, $errors);
        self::assertSame([], $errors->added);
        self::assertSame('webmcp', $ucp->meta[Trusteed_Checkout_Enforcer::CHANNEL_META_KEY] ?? null);

        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN, '1');
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_CHANNEL, 'webmcp');
        $blocks = new Trusteed_Ucp_Test_Order();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::ALLOW))->enforce_rules_blocks($blocks, null);
        // La única diferencia es el alcance de la huella: UCP no cuenta el método de pago (lo elige el comprador después).
        $blocks_meta = $blocks->meta;
        unset($blocks_meta[Trusteed_Order_Fingerprint::META_FINGERPRINT], $blocks_meta[Trusteed_Order_Fingerprint::META_SCOPE]);
        $ucp_meta = $ucp->meta;
        unset($ucp_meta[Trusteed_Order_Fingerprint::META_FINGERPRINT], $ucp_meta[Trusteed_Order_Fingerprint::META_SCOPE]);
        self::assertSame($blocks_meta, $ucp_meta, 'mismas metas que la rama ALLOW de blocks');
    }

    public function test_it_does_not_evaluate_twice_when_store_api_already_ran_update_order_from_request(): void
    {
        $GLOBALS['__amcp_did_action']['woocommerce_store_api_checkout_update_order_from_request'] = 1;
        $client = self::client(Trusteed_Eval_Outcome::BLOCK);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, 'did:web:agent.example.com');
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(0, $client->calls);
        self::assertSame([], $errors->added);
    }
}
