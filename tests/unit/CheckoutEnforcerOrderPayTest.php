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

if (!class_exists('Trusteed_Pay_T_Session')) {
    final class Trusteed_Pay_T_Session
    {
        public array $data = [];
        public function get(string $key) { return $this->data[$key] ?? null; }
        public function set(string $key, $value): void { $this->data[$key] = $value; }
        public function save_data(): void {}
    }

    final class Trusteed_Pay_T_Item
    {
        public function __construct(private int $pid = 7, private int $qty = 1, private string $sub = '50.00') {}
        public function get_product_id(): int { return $this->pid; }
        public function get_variation_id(): int { return 0; }
        public function get_quantity(): int { return $this->qty; }
        public function get_subtotal(): string { return $this->sub; }
    }

    class Trusteed_Pay_T_Order
    {
        public array $meta = [];
        public array $addr = [
            'shipping' => ['first_name' => 'Ana', 'address_1' => 'Calle Mayor 1', 'city' => 'Madrid', 'postcode' => '28001', 'country' => 'ES'],
            'billing'  => ['first_name' => 'Ana', 'address_1' => 'Calle Mayor 1', 'city' => 'Madrid', 'postcode' => '28001', 'country' => 'ES'],
        ];
        public string $method = 'stripe';
        public function get_id(): int { return 99; }
        public function get_currency(): string { return 'EUR'; }
        public function get_total() { return '50.00'; }
        public function get_items(): array { return [new Trusteed_Pay_T_Item()]; }
        public function get_coupon_codes(): array { return []; }
        public function get_address(string $type = 'billing'): array { return $this->addr[$type]; }
        public function get_billing_country(): string { return $this->addr['billing']['country']; }
        public function get_shipping_country(): string { return $this->addr['shipping']['country']; }
        public function get_payment_method(): string { return $this->method; }
        public function set_payment_method(string $m): void { $this->method = $m; }
        public function get_shipping_address_1(): string { return $this->addr['shipping']['address_1']; }
        public function get_shipping_address_2(): string { return ''; }
        public function get_shipping_company(): string { return ''; }
        public function get_billing_company(): string { return ''; }
        public function get_meta(string $key, bool $single = true) { return $this->meta[$key] ?? ''; }
        public function update_meta_data(string $key, $value): void { $this->meta[$key] = $value; }
        public function save_meta_data(): void {}
    }
}

/**
 * Pagar un pedido que ya existe: si lo evaluado no cambió, pasa sin llamada; si cambió (dirección, país, método), se
 * evalúa con las reglas de quien lo hizo y, si no pasa, WooCommerce recibe un aviso de error y no cobra.
 */
final class CheckoutEnforcerOrderPayTest extends TestCase
{
    private Trusteed_Pay_T_Session $session;

    protected function setUp(): void
    {
        $this->session = new Trusteed_Pay_T_Session();
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => $this->session, 'cart' => null];
        $GLOBALS['__amcp_wc_notices'] = [];
        Stub_Captured_Hooks_Registry::$hooks = [];
        $_POST = [];
        $_GET = [];
    }

    protected function tearDown(): void
    {
        unset($GLOBALS['trusteed_test_wc']);
        $GLOBALS['__amcp_wc_notices'] = [];
        $_POST = [];
    }

    private static function client(string $outcome): object
    {
        return new class('https://api.trusteed.test', 'inst', 'example-secret', new Trusteed_Eval_Result($outcome, 'ok', 200)) extends Trusteed_Enforcement_Api_Client {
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

    private function enforcer(object $client): Trusteed_Checkout_Enforcer
    {
        return new Trusteed_Checkout_Enforcer($client, 'merchant-pay', 'inst', null, 'enforce', null);
    }

    private function stamped(bool $agentic, string $did = ''): Trusteed_Pay_T_Order
    {
        $order = new Trusteed_Pay_T_Order();
        $order->meta[Trusteed_Order_Fingerprint::META_FINGERPRINT] = Trusteed_Order_Fingerprint::compute($order);
        $order->meta[Trusteed_Order_Fingerprint::META_AGENTIC]     = $agentic ? '1' : '0';
        $order->meta[Trusteed_Order_Fingerprint::META_ORDER_ID]    = '99';
        if ('' !== $did) {
            $order->meta['_trusteed_agent_did'] = $did;
        }
        return $order;
    }

    private function errors(): int
    {
        return count(array_filter($GLOBALS['__amcp_wc_notices'], static fn($n) => 'error' === $n[0]));
    }

    // ── La huella ────────────────────────────────────────────────────────────

    public function test_the_fingerprint_changes_with_street_country_method_total_and_lines_and_not_with_a_retry(): void
    {
        $o    = new Trusteed_Pay_T_Order();
        $base = Trusteed_Order_Fingerprint::compute($o);
        self::assertSame($base, Trusteed_Order_Fingerprint::compute($o), 'mismo pedido, misma huella');
        self::assertSame($base, Trusteed_Order_Fingerprint::compute($o, 'stripe'), 'el mismo metodo enviado no cambia nada');
        self::assertNotSame($base, Trusteed_Order_Fingerprint::compute($o, 'cod'));
        $o->addr['shipping']['address_1'] = 'Apartado de correos 12';
        self::assertNotSame($base, Trusteed_Order_Fingerprint::compute($o), 'la calle de envio');
        $o = new Trusteed_Pay_T_Order();
        $o->addr['billing']['country'] = 'US';
        self::assertNotSame($base, Trusteed_Order_Fingerprint::compute($o), 'el pais de facturacion');
        self::assertDoesNotMatchRegularExpression('/Mayor|Madrid|Ana/', Trusteed_Order_Fingerprint::compute(new Trusteed_Pay_T_Order()), 'solo un hash');
    }

    public function test_a_fingerprint_copied_to_another_order_counts_as_no_fingerprint(): void
    {
        $b = new class() extends Trusteed_Pay_T_Order {
            public function get_id(): int { return 100; }
        };
        $b->meta = $this->stamped(false)->meta; // metas copiadas del pedido 99
        $b->addr['shipping']['address_1'] = 'Apartado de correos 3';
        $client = self::client(Trusteed_Eval_Outcome::BLOCK);
        $this->enforcer($client)->enforce_order_pay($b);
        self::assertSame([], $client->payloads, 'sin huella propia: como hoy, no se evalua');
        self::assertSame(0, $this->errors());
    }

    // ── Pagar de nuevo sin cambios ───────────────────────────────────────────

    public function test_retrying_the_payment_without_changes_makes_no_call_and_no_notice(): void
    {
        $client = self::client(Trusteed_Eval_Outcome::BLOCK);
        $this->enforcer($client)->enforce_order_pay($this->stamped(false));
        self::assertSame([], $client->payloads);
        self::assertSame(0, $this->errors());
    }

    public function test_an_order_without_fingerprint_is_not_evaluated(): void
    {
        $client = self::client(Trusteed_Eval_Outcome::BLOCK);
        $order  = new Trusteed_Pay_T_Order();
        $order->addr['shipping']['address_1'] = 'Apartado de correos 1';
        $this->enforcer($client)->enforce_order_pay($order);
        self::assertSame([], $client->payloads, 'pedido anterior, manual o de la API REST');
        self::assertSame(0, $this->errors());
    }

    // ── Pagar con algo distinto de lo evaluado ───────────────────────────────

    public function test_a_changed_shipping_street_a_changed_billing_country_and_a_forbidden_method_are_evaluated_and_refused(): void
    {
        $cases = [
            'apartado postal' => static function (Trusteed_Pay_T_Order $o): void { $o->addr['shipping']['address_1'] = 'Apartado de correos 9'; },
            'pais de facturacion' => static function (Trusteed_Pay_T_Order $o): void { $o->addr['billing']['country'] = 'US'; },
            'metodo prohibido' => static function (Trusteed_Pay_T_Order $o): void { $_POST['payment_method'] = 'cod'; },
        ];
        foreach ($cases as $name => $change) {
            $GLOBALS['__amcp_wc_notices'] = [];
            $_POST = [];
            $order = $this->stamped(false);
            $change($order);
            $client = self::client(Trusteed_Eval_Outcome::BLOCK);
            $this->enforcer($client)->enforce_order_pay($order);
            self::assertCount(1, $client->payloads, $name);
            self::assertSame(1, $this->errors(), "$name: WooCommerce recibe un error y no cobra");
        }
    }

    public function test_the_payment_method_sent_is_the_one_evaluated(): void
    {
        $_POST['payment_method'] = 'cod';
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $order  = $this->stamped(false);
        $this->enforcer($client)->enforce_order_pay($order);
        self::assertSame('cod', $client->payloads[0]['orderContext']['paymentMethod'] ?? null);
    }

    public function test_an_allowed_change_updates_the_fingerprint_so_a_retry_is_not_checked_again(): void
    {
        $order = $this->stamped(false);
        $order->addr['shipping']['postcode'] = '08001';
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->enforcer($client)->enforce_order_pay($order);
        self::assertSame(0, $this->errors());
        $again = self::client(Trusteed_Eval_Outcome::BLOCK);
        $this->enforcer($again)->enforce_order_pay($order);
        self::assertSame([], $again->payloads);
    }

    // ── Quien lo hizo manda, no la sesion de quien paga ──────────────────────

    public function test_an_order_made_by_a_person_is_a_persons_even_if_the_payer_session_carries_an_agent_mark(): void
    {
        Trusteed_Agent_Mark::stamp($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, 'did:web:agent.example.com');
        $order = $this->stamped(false);
        $order->addr['shipping']['city'] = 'Sevilla';
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->enforcer($client)->enforce_order_pay($order);
        self::assertArrayNotHasKey('endpointClass', $client->payloads[0]);
        self::assertNull($client->payloads[0]['agentId'] ?? null);
        self::assertSame('did:web:agent.example.com', $this->session->get(Trusteed_Cart_Bridge::SESSION_AGENT_ID), 'la sesion de quien paga no se toca');
    }

    public function test_an_order_made_by_an_agent_keeps_the_agents_rules_even_if_a_person_pays_it(): void
    {
        $order = $this->stamped(true, 'did:web:agent.example.com');
        $order->addr['shipping']['city'] = 'Sevilla';
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->enforcer($client)->enforce_order_pay($order);
        self::assertSame('agentic_endpoint', $client->payloads[0]['endpointClass'] ?? null);
        self::assertSame('did:web:agent.example.com', $client->payloads[0]['agentId'] ?? null);
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'no marca a quien paga');
    }

    public function test_an_outage_of_ours_holds_nobody_when_paying_an_existing_order(): void
    {
        foreach ([true, false] as $agentic) {
            $GLOBALS['__amcp_wc_notices'] = [];
            $order = $this->stamped($agentic);
            $order->addr['shipping']['city'] = 'Sevilla';
            $this->enforcer(self::client(Trusteed_Eval_Outcome::INDETERMINATE))->enforce_order_pay($order);
            self::assertSame(0, $this->errors(), $agentic ? 'pedido de agente' : 'pedido de persona');
        }
    }

    // ── Pedidos creados por Trusteed ─────────────────────────────────────────

    public function test_an_order_created_by_trusteed_is_sealed_without_the_payment_method_and_changing_it_does_not_ask_again(): void
    {
        $order = new Trusteed_Pay_T_Order();
        $order->method = 'trusteed_agent';
        $this->enforcer(self::client(Trusteed_Eval_Outcome::ALLOW))->evaluate_order_for_agent_api($order, 'did:web:agent.example.com');
        self::assertSame('no_method', $order->meta[Trusteed_Order_Fingerprint::META_SCOPE] ?? null);
        self::assertSame('1', $order->meta[Trusteed_Order_Fingerprint::META_AGENTIC] ?? null);
        $_POST['payment_method'] = 'stripe';
        $same = self::client(Trusteed_Eval_Outcome::BLOCK);
        $this->enforcer($same)->enforce_order_pay($order);
        self::assertSame([], $same->payloads, 'el comprador elige otro metodo: no se vuelve a pedir');
        $order->addr['shipping']['address_1'] = 'Apartado de correos 7';
        $changed = self::client(Trusteed_Eval_Outcome::BLOCK);
        $this->enforcer($changed)->enforce_order_pay($order);
        self::assertCount(1, $changed->payloads, 'si cambia lo demas, se evalua');
        self::assertSame(1, $this->errors());
    }

    public function test_a_blocked_trusteed_order_is_not_sealed(): void
    {
        $order = new Trusteed_Pay_T_Order();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::BLOCK))->evaluate_order_for_agent_api($order, null);
        self::assertArrayNotHasKey(Trusteed_Order_Fingerprint::META_FINGERPRINT, $order->meta);
    }

    // ── Un pedido de agente no pasa a ser de persona ─────────────────────────

    public function test_an_agents_order_stays_an_agents_when_it_goes_through_the_blocks_checkout_with_a_clean_session(): void
    {
        $order = $this->stamped(true, 'did:web:agent.example.com');
        $order->addr['shipping']['city'] = 'Sevilla'; // cambió: sin cambios no se evalúa
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->enforcer($client)->enforce_rules_blocks($order, null);
        self::assertSame('agentic_endpoint', $client->payloads[0]['endpointClass'] ?? null);
        self::assertSame('1', $order->meta[Trusteed_Order_Fingerprint::META_AGENTIC], 'no se rebaja a persona');
        $order->addr['shipping']['city'] = 'Cadiz';
        $again = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->enforcer($again)->enforce_rules_blocks($order, null);
        self::assertSame('agentic_endpoint', $again->payloads[0]['endpointClass'] ?? null);
    }

    public function test_a_stamped_order_paid_through_the_blocks_route_without_changes_is_not_evaluated_again(): void
    {
        foreach ([true, false] as $agentic) {
            $order  = $this->stamped($agentic);
            $client = self::client(Trusteed_Eval_Outcome::BLOCK);
            $this->enforcer($client)->enforce_rules_blocks($order, null);
            self::assertSame([], $client->payloads, $agentic ? 'agente' : 'persona');
        }
        $order = $this->stamped(false);
        $order->addr['shipping']['address_1'] = 'Otra calle 4';
        $client = self::client(Trusteed_Eval_Outcome::ALLOW);
        $this->enforcer($client)->enforce_rules_blocks($order, null);
        self::assertCount(1, $client->payloads, 'con cambios se evalúa');
    }

    public function test_an_order_sealed_without_method_keeps_that_scope_when_it_changes_and_is_allowed(): void
    {
        $order = new Trusteed_Pay_T_Order();
        $order->meta[Trusteed_Order_Fingerprint::META_FINGERPRINT] = Trusteed_Order_Fingerprint::compute($order, null, false);
        $order->meta[Trusteed_Order_Fingerprint::META_SCOPE]       = 'no_method';
        $order->meta[Trusteed_Order_Fingerprint::META_AGENTIC]     = '1';
        $order->meta[Trusteed_Order_Fingerprint::META_ORDER_ID]    = '99';
        $order->addr['shipping']['city'] = 'Sevilla'; // cambia y se permite: se vuelve a sellar
        $_POST['payment_method'] = 'stripe';
        $this->enforcer(self::client(Trusteed_Eval_Outcome::ALLOW))->enforce_order_pay($order);
        self::assertSame('no_method', $order->meta[Trusteed_Order_Fingerprint::META_SCOPE], 'el alcance anterior se conserva');
        // Otro cambio de método después no vuelve a evaluar lo ya aprobado.
        $_POST['payment_method'] = 'paypal';
        $later = self::client(Trusteed_Eval_Outcome::BLOCK);
        $this->enforcer($later)->enforce_order_pay($order);
        unset($_POST['payment_method']);
        self::assertSame([], $later->payloads);
    }

    public function test_the_blocks_route_also_keeps_the_scope_when_it_reseals(): void
    {
        $order = new Trusteed_Pay_T_Order();
        $order->meta[Trusteed_Order_Fingerprint::META_FINGERPRINT] = Trusteed_Order_Fingerprint::compute($order, null, false);
        $order->meta[Trusteed_Order_Fingerprint::META_SCOPE]       = 'no_method';
        $order->meta[Trusteed_Order_Fingerprint::META_AGENTIC]     = '1';
        $order->meta[Trusteed_Order_Fingerprint::META_ORDER_ID]    = '99';
        $order->addr['shipping']['city'] = 'Cadiz';
        $this->enforcer(self::client(Trusteed_Eval_Outcome::ALLOW))->enforce_rules_blocks($order, null);
        self::assertSame('no_method', $order->meta[Trusteed_Order_Fingerprint::META_SCOPE]);
    }

    public function test_the_fingerprint_metas_are_protected_from_rest_keys(): void
    {
        foreach (['_trusteed_eval_fingerprint', '_trusteed_eval_agentic', '_trusteed_eval_order', '_trusteed_eval_scope'] as $k) {
            self::assertContains($k, Trusteed_Rest_Order_Meta_Guard::PROTECTED_KEYS);
        }
    }

    // ── Se guarda al permitir y nunca al rechazar ────────────────────────────

    public function test_blocks_allow_stamps_the_fingerprint_and_a_block_does_not(): void
    {
        $order = new Trusteed_Pay_T_Order();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::ALLOW))->enforce_rules_blocks($order, null);
        self::assertSame(Trusteed_Order_Fingerprint::compute($order), $order->meta[Trusteed_Order_Fingerprint::META_FINGERPRINT] ?? null);
        self::assertSame('0', $order->meta[Trusteed_Order_Fingerprint::META_AGENTIC] ?? null);
        $blocked = new Trusteed_Pay_T_Order();
        try {
            $this->enforcer(self::client(Trusteed_Eval_Outcome::BLOCK))->enforce_rules_blocks($blocked, null);
        } catch (\Throwable $e) {
            // el rechazo es lo esperado
        }
        self::assertArrayNotHasKey(Trusteed_Order_Fingerprint::META_FINGERPRINT, $blocked->meta);
    }

    public function test_an_agents_allowed_order_is_stamped_as_an_agents(): void
    {
        Trusteed_Agent_Mark::stamp($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN);
        $order = new Trusteed_Pay_T_Order();
        $this->enforcer(self::client(Trusteed_Eval_Outcome::ALLOW))->enforce_rules_blocks($order, null);
        self::assertSame('1', $order->meta[Trusteed_Order_Fingerprint::META_AGENTIC] ?? null);
    }

    public function test_the_three_hooks_are_registered(): void
    {
        $src = (string) file_get_contents(__DIR__ . '/../../includes/class-checkout-enforcer.php');
        foreach (['woocommerce_before_pay_action', 'woocommerce_checkout_order_processed', 'woocommerce_store_api_checkout_order_processed'] as $hook) {
            self::assertStringContainsString("add_action( '$hook'", $src);
        }
    }
}
