<?php

declare(strict_types=1);

use PHPUnit\Framework\Attributes\PreserveGlobalState;
use PHPUnit\Framework\Attributes\RunInSeparateProcess;
use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-cart-bridge.php';
require_once __DIR__ . '/../../includes/class-cart-signals.php';
require_once __DIR__ . '/../../includes/class-enforcement-api-client.php';
require_once __DIR__ . '/../../includes/class-offline-safety-valve-evaluator.php';
require_once __DIR__ . '/../../includes/class-agent-event-webhook.php';
require_once __DIR__ . '/../../includes/class-classic-meta-persister.php';
require_once __DIR__ . '/../../includes/class-checkout-enforcer.php';
require_once __DIR__ . '/../../includes/class-r043-hitl-gate.php';

if (!class_exists('Trusteed_R043_T_Session')) {
    final class Trusteed_R043_T_Session
    {
        public array $data = [];
        public function get(string $key) { return $this->data[$key] ?? null; }
        public function set(string $key, $value): void { $this->data[$key] = $value; }
        public function save_data(): void {}
    }

    final class Trusteed_R043_T_Order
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

    final class Trusteed_R043_T_Cart
    {
        public int $id = 0;
        public function get_total($ctx = 'view') { return '50.00'; }
        public function get_cart(): array { return []; }
        public function get_cart_contents_count(): int { return 0; }
        public function get_applied_coupons(): array { return []; }
    }
}

/**
 * R043 («la compra de un agente necesita aprobación de la tienda») se rechaza ANTES de crear o cobrar el pedido
 * en el checkout clásico y en el de bloques/Store API.
 * El camino de la API de Trusteed (evaluate_order_for_agent_api) NO cambia: ahí la aprobación ya la gestionó el servidor.
 */
final class CheckoutEnforcerR043RejectionTest extends TestCase
{
    private const PAYLOAD = ['rule_code' => 'R043.agent-checkout-approval-required', 'reason' => 'needs approval', 'evaluation_id' => 'ev-1'];

    private Trusteed_R043_T_Session $session;

    protected function setUp(): void
    {
        $this->session = new Trusteed_R043_T_Session();
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => $this->session, 'cart' => new Trusteed_R043_T_Cart()];
        $GLOBALS['__amcp_did_action'] = [];
        Stub_Captured_Hooks_Registry::$hooks = [];
        $_GET = [];
        $_POST = [];
    }

    protected function tearDown(): void
    {
        unset($GLOBALS['trusteed_test_wc'], $GLOBALS['__amcp_did_action']);
        Stub_Captured_Hooks_Registry::$hooks = [];
        $_POST = [];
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

    private static function next_result(object $client, string $outcome, ?array $hitl = null): void
    {
        (new ReflectionProperty($client, 'eval'))->setValue($client, new Trusteed_Eval_Result($outcome, 'ok', 200, $hitl));
    }

    private function enforcer(object $client): Trusteed_Checkout_Enforcer
    {
        return new Trusteed_Checkout_Enforcer($client, 'merchant-r043', 'inst', null, 'enforce', null);
    }

    private function agent_marked(): void
    {
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN, '1');
    }

    // ── Checkout clásico ────────────────────────────────────────────────────

    public function test_classic_rejects_an_agent_purchase_that_needs_approval_before_any_order_exists(): void
    {
        $this->agent_marked();
        $client = self::client(Trusteed_Eval_Outcome::BLOCK, self::PAYLOAD);
        try {
            $this->enforcer($client)->enforce_rules_classic();
            self::fail('el checkout clásico debía lanzar una excepción');
        } catch (\Exception $e) {
            // esc_html__ escapa el apóstrofo en el clásico (como el resto de sus mensajes): se compara ya decodificado.
            self::assertSame("We could not complete your order right now. If you are shopping yourself, please try again in a little while. If it keeps happening, contact the store.", html_entity_decode($e->getMessage(), ENT_QUOTES));
            self::assertStringNotContainsString('notified', $e->getMessage(), 'no promete que ya se avisó a la tienda');
        }
        self::assertSame(1, $client->calls);
        self::assertSame([], Stub_Captured_Hooks_Registry::$hooks, 'no se registra ningún sellado de pedido');
    }

    public function test_classic_agent_allowed_still_buys(): void
    {
        $this->agent_marked();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::ALLOW))->enforce_rules_classic();
        $this->addToAssertionCount(1);
    }

    public function test_classic_plain_block_keeps_its_own_message(): void
    {
        $this->agent_marked();
        $this->expectException(\Exception::class);
        $this->expectExceptionMessage('did not pass');
        $this->enforcer(self::client(Trusteed_Eval_Outcome::BLOCK))->enforce_rules_classic();
    }

    public function test_classic_person_is_not_affected_and_is_evaluated_as_a_person(): void
    {
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->enforcer($client)->enforce_rules_classic();
        self::assertArrayNotHasKey('endpointClass', $client->payloads[0]);
    }

    public function test_classic_stale_approval_of_a_previous_evaluation_does_not_block_the_next_one(): void
    {
        $this->agent_marked();
        $client   = self::client(Trusteed_Eval_Outcome::BLOCK, self::PAYLOAD);
        $enforcer = $this->enforcer($client);
        try {
            $enforcer->enforce_rules_classic();
            self::fail('la primera evaluación debía rechazarse');
        } catch (\Exception $e) {
            self::assertStringContainsString('We could not complete your order right now', $e->getMessage());
        }
        self::next_result($client, Trusteed_Eval_Outcome::ALLOW);
        $enforcer->enforce_rules_classic();
        $this->addToAssertionCount(1);
    }

    public function test_the_agent_mark_survives_an_approval_rejection_and_is_still_consumed_by_a_plain_allow(): void
    {
        $this->agent_marked();
        $client   = self::client(Trusteed_Eval_Outcome::BLOCK, self::PAYLOAD);
        $enforcer = $this->enforcer($client);
        try {
            $enforcer->enforce_rules_classic();
        } catch (\Exception $e) {
            // esperado
        }
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'el reenvío sigue siendo de un agente');
        self::next_result($client, Trusteed_Eval_Outcome::ALLOW);
        $enforcer->enforce_rules_classic();
        self::assertSame('agentic_endpoint', $client->payloads[1]['endpointClass'] ?? null, 'el reenvío no pasa por persona');
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'un ALLOW limpio ya no gasta la marca: caduca');
    }

    // ── Checkout de bloques / Store API ─────────────────────────────────────

    public function test_blocks_without_route_exception_class_still_rejects_instead_of_continuing(): void
    {
        if (class_exists('\Automattic\WooCommerce\StoreApi\Exceptions\RouteException')) {
            self::markTestSkipped('RouteException cargada por otro test');
        }
        $this->agent_marked();
        try {
            $this->enforcer(self::client(Trusteed_Eval_Outcome::BLOCK, self::PAYLOAD))->enforce_rules_blocks(new Trusteed_R043_T_Order(), null);
            self::fail('el checkout de bloques debía lanzar una excepción');
        } catch (\Exception $e) {
            self::assertStringContainsString('We could not complete your order right now', $e->getMessage());
        }
    }

    #[RunInSeparateProcess]
    #[PreserveGlobalState(false)]
    public function test_blocks_throws_route_exception_403_with_code_trusteed_hitl_required(): void
    {
        require_once __DIR__ . '/StoreApiRouteExceptionStub.php';
        $this->agent_marked();
        $order = new Trusteed_R043_T_Order();
        try {
            $this->enforcer(self::client(Trusteed_Eval_Outcome::BLOCK, self::PAYLOAD))->enforce_rules_blocks($order, null);
            self::fail('el checkout de bloques debía lanzar RouteException');
        } catch (\Automattic\WooCommerce\StoreApi\Exceptions\RouteException $e) {
            self::assertSame('trusteed_hitl_required', $e->error_code);
            self::assertSame(403, $e->getCode());
            self::assertSame(['rule_code' => 'R043.agent-checkout-approval-required'], $e->additional_data);
            self::assertSame("We could not complete your order right now. If you are shopping yourself, please try again in a little while. If it keeps happening, contact the store.", $e->getMessage());
        }
        self::assertSame([], $order->meta, 'no se sella ninguna meta de ALLOW');
    }

    public function test_blocks_agent_allowed_and_person_still_buy(): void
    {
        $this->agent_marked();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::ALLOW))->enforce_rules_blocks(new Trusteed_R043_T_Order(), null);
        $person = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN, null);
        $this->enforcer($person)->enforce_rules_blocks(new Trusteed_R043_T_Order(), null);
        self::assertArrayNotHasKey('endpointClass', $person->payloads[0]);
    }

    // ── PUT/PATCH de la Store API: editar el borrador no cobra y no evalúa ───

    private static function request(string $method): object
    {
        return new class($method) {
            public function __construct(private string $m) {}
            public function get_method(): string { return $this->m; }
        };
    }

    public function test_blocks_put_and_patch_do_not_evaluate_and_do_not_spend_the_agent_mark(): void
    {
        foreach (['PUT', 'put', 'PATCH'] as $method) {
            $this->agent_marked();
            $client = self::client(Trusteed_Eval_Outcome::ALLOW);
            $this->enforcer($client)->enforce_rules_blocks(new Trusteed_R043_T_Order(), self::request($method));
            self::assertSame(0, $client->calls, "$method no evalúa");
            self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), "$method no gasta la marca");
        }
    }

    public function test_blocks_post_still_evaluates(): void
    {
        $this->agent_marked();
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->enforcer($client)->enforce_rules_blocks(new Trusteed_R043_T_Order(), self::request('POST'));
        self::assertSame(1, $client->calls);
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'el POST que cobra tampoco gasta la marca con un ALLOW limpio');
    }

    public function test_the_put_loophole_is_closed_reject_at_30_then_put_then_post_still_evaluates_as_an_agent(): void
    {
        $this->agent_marked();
        $client   = self::client(Trusteed_Eval_Outcome::BLOCK, self::PAYLOAD);
        $enforcer = $this->enforcer($client);
        try {
            $enforcer->enforce_rules_blocks(new Trusteed_R043_T_Order(), self::request('POST'));
        } catch (\Throwable $e) {
            // rechazo esperado
        }
        self::next_result($client, Trusteed_Eval_Outcome::ALLOW);
        $enforcer->enforce_rules_blocks(new Trusteed_R043_T_Order(), self::request('PUT'));
        self::next_result($client, Trusteed_Eval_Outcome::BLOCK, self::PAYLOAD);
        try {
            $enforcer->enforce_rules_blocks(new Trusteed_R043_T_Order(), self::request('POST'));
            self::fail('el POST final debía seguir tratando al agente como agente');
        } catch (\Throwable $e) {
            self::assertStringContainsString('We could not complete your order right now', $e->getMessage());
        }
        self::assertSame('agentic_endpoint', $client->payloads[1]['endpointClass'] ?? null);
    }

    public function test_every_store_api_entrance_runs_through_the_same_hook(): void
    {
        // Pagos exprés (Apple/Google Pay, PayPal en bloques) entran por POST wc/store/v1/checkout: mismo gancho.
        $source = (string) file_get_contents(__DIR__ . '/../../includes/class-checkout-enforcer.php');
        self::assertMatchesRegularExpression(
            "/add_action\\(\\s*'woocommerce_store_api_checkout_update_order_from_request',\\s*array\\(\\s*\\\$this,\\s*'enforce_rules_blocks'\\s*\\),\\s*10,\\s*2\\s*\\)/",
            $source
        );
    }

    // ── Camino de la API de Trusteed: NO cambia ─────────────────────────────

    public function test_orders_api_path_still_gets_allow_when_the_server_asks_for_approval(): void
    {
        // La API de pedidos de Trusteed recibe ALLOW.
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => null, 'cart' => null];
        $client = self::client(Trusteed_Eval_Outcome::BLOCK, self::PAYLOAD);
        $order  = new Trusteed_R043_T_Order();
        self::assertSame('ALLOW', $this->enforcer($client)->evaluate_order_for_agent_api($order, 'did:web:agent.example.com'));
        self::assertSame(1, $client->calls);
        self::assertSame('agentic_endpoint', $client->payloads[0]['endpointClass'] ?? null);
    }

    public function test_orders_api_path_still_blocks_a_plain_rule_block(): void
    {
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => null, 'cart' => null];
        self::assertSame('BLOCK', $this->enforcer(self::client(Trusteed_Eval_Outcome::BLOCK))->evaluate_order_for_agent_api(new Trusteed_R043_T_Order(), null));
    }

    // ── Sin gancho de pedido pendiente ─────────────────────────────────────────────────────────

    public function test_the_old_freeze_hook_and_session_parking_are_gone(): void
    {
        foreach (['on_order_processed', 'park_in_session', 'register'] as $method) {
            self::assertFalse(method_exists('Trusteed_R043_Hitl_Gate', $method), $method);
        }
        self::assertFalse(defined('Trusteed_R043_Hitl_Gate::SESSION_HITL_PENDING'));
        $plugin = (string) file_get_contents(__DIR__ . '/../../includes/class-plugin.php');
        self::assertStringNotContainsString('Trusteed_R043_Hitl_Gate::register', $plugin);
        $enforcer = (string) file_get_contents(__DIR__ . '/../../includes/class-checkout-enforcer.php');
        self::assertStringNotContainsString('park_in_session', $enforcer);
        self::assertStringNotContainsString('SESSION_HITL_PENDING', $enforcer);
    }

    public function test_detection_helpers_used_by_the_api_client_are_kept(): void
    {
        self::assertTrue(method_exists('Trusteed_R043_Hitl_Gate', 'is_hitl_response'));
        self::assertTrue(method_exists('Trusteed_R043_Hitl_Gate', 'rule_code_from'));
    }

    public function test_a_rejection_leaves_nothing_parked_in_the_session(): void
    {
        $this->agent_marked();
        try {
            $this->enforcer(self::client(Trusteed_Eval_Outcome::BLOCK, self::PAYLOAD))->enforce_rules_classic();
        } catch (\Exception $e) {
            // esperado
        }
        $live = array_filter($this->session->data, static fn($v) => null !== $v);
        self::assertSame([Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN], array_keys($live));
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN));
    }
}
