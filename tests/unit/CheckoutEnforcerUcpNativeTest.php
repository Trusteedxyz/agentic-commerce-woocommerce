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
    }

    protected function tearDown(): void
    {
        unset($GLOBALS['trusteed_test_wc'], $GLOBALS['__amcp_did_action']);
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

    public function test_allow_with_parked_approval_leaves_the_order_unpayable_and_clears_the_payload(): void
    {
        // El servidor pide aprobación (BLOCK + payload): run_evaluation lo aparca y devuelve ALLOW.
        $client = self::client(Trusteed_Eval_Outcome::BLOCK, self::HITL_PAYLOAD);
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(['trusteed_hitl_required'], array_keys($errors->added));
        self::assertStringContainsString('approval', $errors->added['trusteed_hitl_required']);
        self::assertNull($this->session->get(Trusteed_R043_Hitl_Gate::SESSION_HITL_PENDING));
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

    public function test_store_api_path_is_untouched_even_with_a_parked_approval(): void
    {
        $GLOBALS['__amcp_did_action']['woocommerce_store_api_checkout_update_order_from_request'] = 1;
        $this->session->set(Trusteed_R043_Hitl_Gate::SESSION_HITL_PENDING, self::HITL_PAYLOAD);
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(0, $client->calls);
        self::assertSame([], $errors->added);
        self::assertSame(self::HITL_PAYLOAD, $this->session->get(Trusteed_R043_Hitl_Gate::SESSION_HITL_PENDING));
    }

    public function test_stale_parked_payload_from_another_checkout_does_not_block_a_clean_allow(): void
    {
        $this->session->set(Trusteed_R043_Hitl_Gate::SESSION_HITL_PENDING, ['rule_code' => 'old']);
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::ALLOW))->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame([], $errors->added);
        self::assertNull($this->session->get(Trusteed_R043_Hitl_Gate::SESSION_HITL_PENDING));
    }

    public function test_block_with_a_stale_parked_payload_leaves_the_session_clean(): void
    {
        $this->session->set(Trusteed_R043_Hitl_Gate::SESSION_HITL_PENDING, ['rule_code' => 'old']);
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::BLOCK))->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(['trusteed_agent_blocked'], array_keys($errors->added));
        self::assertNull($this->session->get(Trusteed_R043_Hitl_Gate::SESSION_HITL_PENDING));
    }

    public function test_approval_parked_by_this_evaluation_blocks_even_without_a_session(): void
    {
        // Sin sesión park_in_session no hace nada: la aprobación se sigue frenando.
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => null, 'cart' => new Trusteed_Ucp_Test_Cart()];
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::BLOCK, self::HITL_PAYLOAD))->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(['trusteed_hitl_required'], array_keys($errors->added));
    }

    public function test_approval_parked_earlier_by_the_same_instance_does_not_leak_into_a_clean_allow(): void
    {
        $client   = self::client(Trusteed_Eval_Outcome::BLOCK, self::HITL_PAYLOAD);
        $enforcer = $this->enforcer($client);
        // 1.ª evaluación (checkout humano): aparca la aprobación y deja pasar.
        $enforcer->enforce_rules_blocks(new Trusteed_Ucp_Test_Order(), null);
        self::assertNotNull($this->session->get(Trusteed_R043_Hitl_Gate::SESSION_HITL_PENDING));
        // 2.ª evaluación, misma instancia, ahora ALLOW limpio por UCP: no hereda la aprobación de la anterior.
        (new ReflectionProperty($client, 'eval'))->setValue($client, new Trusteed_Eval_Result(Trusteed_Eval_Outcome::ALLOW, 'ok', 200));
        $errors = new Trusteed_Ucp_Test_Errors();
        $enforcer->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame([], $errors->added);
    }

    public function test_evaluator_exception_with_a_stale_payload_fails_closed_and_cleans_the_session(): void
    {
        $this->session->set(Trusteed_R043_Hitl_Gate::SESSION_HITL_PENDING, ['rule_code' => 'old']);
        $client = new class('https://api.trusteed.test', 'inst', 'example-secret') extends Trusteed_Enforcement_Api_Client {
            public function evaluate(array $payload): Trusteed_Eval_Result
            {
                throw new RuntimeException('boom');
            }
        };
        $errors = new Trusteed_Ucp_Test_Errors();
        $this->enforcer($client)->enforce_rules_ucp_native(new Trusteed_Ucp_Test_Order(), $errors);
        self::assertSame(['trusteed_agent_unverifiable'], array_keys($errors->added));
        self::assertNull($this->session->get(Trusteed_R043_Hitl_Gate::SESSION_HITL_PENDING));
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
        self::assertSame($blocks->meta, $ucp->meta, 'mismas metas que la rama ALLOW de blocks');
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
