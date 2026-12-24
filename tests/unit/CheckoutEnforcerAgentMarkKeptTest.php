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

if (!class_exists('Trusteed_Mark_T_Session')) {
    final class Trusteed_Mark_T_Session
    {
        public array $data = [];
        public function get(string $key) { return $this->data[$key] ?? null; }
        public function set(string $key, $value): void { $this->data[$key] = $value; }
        public function save_data(): void {}
    }

    final class Trusteed_Mark_T_Order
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

    final class Trusteed_Mark_T_Cart
    {
        public int $id = 0;
        public function get_total($ctx = 'view') { return '50.00'; }
        public function get_cart(): array { return []; }
        public function get_cart_contents_count(): int { return 0; }
        public function get_applied_coupons(): array { return []; }
    }
}

/**
 * Un agente cuya compra NO sale adelante (BLOCK o aprobación R043) conserva la marca de origen; con «no disponible»
 * no se marca. El id y el token de la sesión se borran siempre. Nunca se marca a quien no era agente.
 */
final class CheckoutEnforcerAgentMarkKeptTest extends TestCase
{
    private const DID = 'did:web:agent.example.com';

    private Trusteed_Mark_T_Session $session;

    protected function setUp(): void
    {
        $this->session = new Trusteed_Mark_T_Session();
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => $this->session, 'cart' => new Trusteed_Mark_T_Cart()];
        Stub_Captured_Hooks_Registry::$hooks = [];
        $_GET = [];
        $_POST = [];
    }

    protected function tearDown(): void
    {
        Trusteed_Agent_Mark::$now_override = null;
        unset($GLOBALS['trusteed_test_wc']);
        Stub_Captured_Hooks_Registry::$hooks = [];
    }

    private static function client(string $outcome, ?array $hitl = null): object
    {
        return new class('https://api.trusteed.test', 'inst', 'example-secret', new Trusteed_Eval_Result($outcome, 'ok', 200, $hitl)) extends Trusteed_Enforcement_Api_Client {
            public array $payloads = [];
            public function __construct(string $a, string $b, string $c, private Trusteed_Eval_Result $eval)
            {
                parent::__construct($a, $b, $c);
            }
            public function evaluate(array $payload): Trusteed_Eval_Result
            {
                $this->payloads[] = $payload;
                return $this->eval;
            }
        };
    }

    private function classic(object $client): void
    {
        (new Trusteed_Checkout_Enforcer($client, 'merchant-mark', 'inst', null, 'enforce', null))->enforce_rules_classic();
    }

    private function try_classic(Trusteed_Checkout_Enforcer $e): void
    {
        try {
            $e->enforce_rules_classic();
        } catch (\Exception $ex) {
            // el rechazo es lo esperado
        }
    }

    public function test_agent_with_only_a_did_keeps_being_an_agent_on_the_retry_after_a_block(): void
    {
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, self::DID);
        $client = self::client(Trusteed_Eval_Outcome::BLOCK);
        $e      = new Trusteed_Checkout_Enforcer($client, 'merchant-mark', 'inst', null, 'enforce', null);
        $this->try_classic($e);
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENT_ID), 'el DID se sigue borrando');
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN));
        $this->try_classic($e);
        self::assertSame('agentic_endpoint', $client->payloads[1]['endpointClass'] ?? null, 'el reintento no pasa por persona');
    }

    public function test_agent_with_only_a_did_keeps_the_mark_through_the_blocks_checkout_too(): void
    {
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, self::DID);
        $client = self::client(Trusteed_Eval_Outcome::BLOCK);
        $e      = new Trusteed_Checkout_Enforcer($client, 'merchant-mark', 'inst', null, 'enforce', null);
        $e->enforce_rules_blocks(new Trusteed_Mark_T_Order(), null);
        $e->enforce_rules_blocks(new Trusteed_Mark_T_Order(), null);
        self::assertSame('agentic_endpoint', $client->payloads[1]['endpointClass'] ?? null);
    }

    public function test_an_outage_does_not_create_a_mark_for_a_link_with_only_a_did(): void
    {
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, self::DID);
        $this->try_classic_with(self::client(Trusteed_Eval_Outcome::INDETERMINATE));
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'una avería nuestra no marca a nadie');
    }

    public function test_an_outage_leaves_an_existing_origin_mark_as_it_was(): void
    {
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN, '1');
        $this->try_classic_with(self::client(Trusteed_Eval_Outcome::INDETERMINATE));
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN));
    }

    public function test_an_internal_error_does_not_create_a_mark_either(): void
    {
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, self::DID);
        $client = new class('https://api.trusteed.test', 'inst', 'example-secret') extends Trusteed_Enforcement_Api_Client {
            public function evaluate(array $payload): Trusteed_Eval_Result
            {
                throw new \RuntimeException('boom');
            }
        };
        $this->try_classic_with($client);
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN));
    }

    public function test_the_mark_follows_the_final_classification_not_the_early_probe(): void
    {
        // Sin DID ni marca ni token: persona. Con la marca ya puesta por el enlace, un BLOCK la conserva.
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN, '1');
        $this->try_classic_with(self::client(Trusteed_Eval_Outcome::BLOCK));
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN));
    }

    private function try_classic_with(object $client): void
    {
        $this->try_classic(new Trusteed_Checkout_Enforcer($client, 'merchant-mark', 'inst', null, 'enforce', null));
    }

    public function test_a_person_blocked_is_never_marked_as_an_agent(): void
    {
        $this->try_classic_with(self::client(Trusteed_Eval_Outcome::BLOCK));
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN));
    }

    public function test_an_agent_who_buys_stays_marked_until_the_mark_expires(): void
    {
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, self::DID);
        $this->classic(self::client(Trusteed_Eval_Outcome::ALLOW));
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'un ALLOW limpio no la gasta');
    }

    public function test_the_ucp_forced_agent_does_not_touch_the_session_mark(): void
    {
        $client = self::client(Trusteed_Eval_Outcome::BLOCK);
        $errors = new class extends WP_Error {
            public function add($code, $message = '', $data = ''): void {}
        };
        (new Trusteed_Checkout_Enforcer($client, 'merchant-mark', 'inst', null, 'enforce', null))->enforce_rules_ucp_native(new Trusteed_Mark_T_Order(), $errors);
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN));
    }

    // ── Caducidad por tiempo (30 minutos desde la última señal) ─────────────

    private const T0 = 1_800_000_000;

    private function at(int $minutes): void
    {
        Trusteed_Agent_Mark::$now_override = self::T0 + $minutes * 60;
    }

    private function ke_endpoint_class(object $client): ?string
    {
        return $client->payloads[array_key_last($client->payloads)]['endpointClass'] ?? null;
    }

    public function test_the_mark_holds_at_29_minutes_and_a_person_goes_free_at_31(): void
    {
        $this->at(0);
        Trusteed_Agent_Mark::stamp($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN);
        foreach ([[29, 'agentic_endpoint'], [31, null]] as [$min, $expected]) {
            $this->at($min);
            $client = self::client(Trusteed_Eval_Outcome::ALLOW);
            $this->classic($client);
            self::assertSame($expected, $this->ke_endpoint_class($client), "a los $min minutos");
        }
    }

    public function test_an_agent_who_bought_is_still_an_agent_for_the_next_purchase_inside_the_window(): void
    {
        $this->at(0);
        Trusteed_Agent_Mark::stamp($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN);
        $this->classic(self::client(Trusteed_Eval_Outcome::ALLOW));
        $this->at(10);
        $second = self::client(Trusteed_Eval_Outcome::BLOCK);
        $this->try_classic(new Trusteed_Checkout_Enforcer($second, 'merchant-mark', 'inst', null, 'enforce', null));
        self::assertSame('agentic_endpoint', $this->ke_endpoint_class($second), 'el producto vetado a agentes ya no pasa por persona');
    }

    public function test_a_rejected_attempt_does_not_extend_the_mark(): void
    {
        $this->at(0);
        Trusteed_Agent_Mark::stamp($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN);
        $this->at(20);
        $this->try_classic(new Trusteed_Checkout_Enforcer(self::client(Trusteed_Eval_Outcome::BLOCK), 'merchant-mark', 'inst', null, 'enforce', null));
        $this->at(31);
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->classic($client);
        self::assertNotSame('agentic_endpoint', $this->ke_endpoint_class($client), 'a los 31 min desde la señal, aunque el rechazo fue a los 20');
    }

    public function test_a_new_signal_restarts_the_clock(): void
    {
        $this->at(0);
        Trusteed_Agent_Mark::stamp($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN);
        $this->at(20);
        $_GET[Trusteed_Cart_Bridge::ORIGIN_PARAM] = 'mcp';
        (new Trusteed_Checkout_Enforcer(self::client(Trusteed_Eval_Outcome::ALLOW), 'merchant-mark', 'inst', null, 'enforce', null))->capture_agent_session();
        $this->at(45);
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN));
    }

    public function test_an_old_mark_without_a_time_counts_as_set_now_once_and_then_expires(): void
    {
        $this->at(0);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN, '1');
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN));
        self::assertSame(self::T0, $this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'se le pone hora una sola vez');
        $this->at(29);
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN));
        self::assertSame(self::T0, $this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'leerla no la renueva');
        $this->at(31);
        self::assertFalse(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'nunca eterna');
    }

    public function test_the_webmcp_channel_lives_as_long_as_the_mark(): void
    {
        $this->at(0);
        Trusteed_Agent_Mark::stamp($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_CHANNEL, 'webmcp');
        $this->at(31);
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->classic($client);
        self::assertNotSame('agentic_endpoint', $this->ke_endpoint_class($client));
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'la caducada se borra');
    }

    public function test_the_held_did_never_outlives_the_mark(): void
    {
        $this->at(0);
        Trusteed_Agent_Mark::stamp($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN);
        $this->session->set(Trusteed_Checkout_Enforcer::SESSION_HELD_DID, self::DID);
        $this->session->set(Trusteed_Checkout_Enforcer::SESSION_HELD_AT, self::T0 + 20 * 60);
        $this->at(31);
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->classic($client);
        self::assertNull($client->payloads[0]['agentId'] ?? null, 'el DID retenido no se usa con la marca caducada');
    }

    public function test_a_did_link_at_29_minutes_renews_the_live_mark_so_the_retry_at_31_is_still_an_agent(): void
    {
        $this->at(0);
        Trusteed_Agent_Mark::stamp($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN);
        $this->at(29);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, self::DID);
        $this->try_classic(new Trusteed_Checkout_Enforcer(self::client(Trusteed_Eval_Outcome::BLOCK), 'merchant-mark', 'inst', null, 'enforce', null));
        $this->at(31);
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->classic($client);
        self::assertSame('agentic_endpoint', $this->ke_endpoint_class($client), 'la señal nueva del minuto 29 reinicia el reloj');
    }

    public function test_a_new_signal_of_another_kind_drops_the_webmcp_channel(): void
    {
        $this->at(0);
        Trusteed_Agent_Mark::stamp($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_CHANNEL, 'webmcp');
        $this->at(10);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, self::DID);
        $this->try_classic(new Trusteed_Checkout_Enforcer(self::client(Trusteed_Eval_Outcome::BLOCK), 'merchant-mark', 'inst', null, 'enforce', null));
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_CHANNEL));
        // Y el enlace marcado también.
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_CHANNEL, 'webmcp');
        $_GET[Trusteed_Cart_Bridge::ORIGIN_PARAM] = 'mcp';
        (new Trusteed_Checkout_Enforcer(self::client(Trusteed_Eval_Outcome::ALLOW), 'merchant-mark', 'inst', null, 'enforce', null))->capture_agent_session();
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_CHANNEL));
    }

    public function test_in_observe_our_own_outage_does_not_mark_even_though_the_agent_goes_through(): void
    {
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, self::DID);
        $client = self::client(Trusteed_Eval_Outcome::INDETERMINATE);
        $this->try_classic(new Trusteed_Checkout_Enforcer($client, 'merchant-mark', 'inst', null, 'observe', null));
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'una avería nuestra no marca, tampoco en observe');
    }

    // ── Pagar sin la credencial: ninguna vía de pago saca a un agente de sus reglas ──

    public function test_the_same_session_mark_makes_the_classic_and_the_blocks_checkout_both_evaluate_as_an_agent(): void
    {
        $this->at(0);
        Trusteed_Agent_Mark::stamp($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN);
        $this->at(5);
        $classic = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->classic($classic);
        $blocks = self::client(Trusteed_Eval_Outcome::ALLOW);
        (new Trusteed_Checkout_Enforcer($blocks, 'merchant-mark', 'inst', null, 'enforce', null))->enforce_rules_blocks(new Trusteed_Mark_T_Order(), null);
        self::assertSame('agentic_endpoint', $this->ke_endpoint_class($classic), 'otra pestaña, checkout clásico');
        self::assertSame('agentic_endpoint', $this->ke_endpoint_class($blocks), 'otra pestaña, checkout de bloques');
    }

    public function test_a_rejected_or_expired_token_is_an_agent_signal_even_without_any_mark(): void
    {
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_TOKEN, 'caducado.o.roto');
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->classic($client);
        self::assertSame('agentic_endpoint', $this->ke_endpoint_class($client), 'una credencial rechazada no es persona');
    }
}
