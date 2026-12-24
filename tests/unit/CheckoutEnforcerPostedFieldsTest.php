<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-cart-bridge.php';
require_once __DIR__ . '/../../includes/class-cart-signals.php';
require_once __DIR__ . '/../../includes/class-enforcement-api-client.php';
require_once __DIR__ . '/../../includes/class-offline-safety-valve-evaluator.php';
require_once __DIR__ . '/../../includes/class-agent-event-webhook.php';
require_once __DIR__ . '/../../includes/class-classic-meta-persister.php';
require_once __DIR__ . '/../../includes/class-multi-add-handler.php';
require_once __DIR__ . '/../../includes/class-browser-agent-signature.php';
require_once __DIR__ . '/../../includes/class-checkout-enforcer.php';
require_once __DIR__ . '/../../includes/class-r043-hitl-gate.php';

if (!function_exists('wp_get_post_terms')) {
    function wp_get_post_terms($post_id, $taxonomy = 'post_tag', $args = [])
    {
        return $GLOBALS['trusteed_test_terms'][$post_id][$taxonomy] ?? [];
    }
}

if (!class_exists('WC_Product')) {
    class WC_Product
    {
        public function __construct(private int $id = 0, private int $parent = 0) {}
        public function get_id() { return $this->id; }
        public function get_parent_id() { return $this->parent; }
    }
}

if (!class_exists('Trusteed_PF_T_Session')) {
    final class Trusteed_PF_T_Session
    {
        public array $data = [];
        public function get(string $key) { return $this->data[$key] ?? null; }
        public function set(string $key, $value): void { $this->data[$key] = $value; }
        public function save_data(): void {}
    }

    final class Trusteed_PF_T_Product extends WC_Product
    {
        public function __construct(private string $price) { parent::__construct(1); }
        public function get_price() { return $this->price; }
        public function get_type() { return 'simple'; }
        public function managing_stock() { return false; }
        public function get_stock_quantity() { return null; }
        public function is_virtual() { return false; }
        public function is_downloadable() { return false; }
    }

    final class Trusteed_PF_T_Cart
    {
        /** @param array<int, array> $items */
        public function __construct(private array $items = [], private bool $needsPayment = true) {}
        public function get_total($ctx = 'view') { return '50.00'; }
        public function get_cart(): array { return $this->items; }
        public function get_cart_contents_count(): int { return count($this->items); }
        public function get_applied_coupons(): array { return []; }
        public function needs_payment(): bool { return $this->needsPayment; }
    }

    final class Trusteed_PF_T_Customer
    {
        public function __construct(private string $billing = '', private string $shipping = '') {}
        public function get_billing_country(): string { return $this->billing; }
        public function get_shipping_country(): string { return $this->shipping; }
    }

    final class Trusteed_PF_T_Countries
    {
        public function country_exists($code): bool { return in_array($code, ['ES', 'FR', 'DE', 'US'], true); }
    }

    final class Trusteed_PF_T_Checkout
    {
        public function __construct(private array $posted) {}
        public function get_posted_data(): array { return $this->posted; }
    }

    final class Trusteed_PF_T_WC
    {
        public $countries;
        public function __construct(public $session, public $cart, private array $posted, public $customer) {
            $this->countries = new Trusteed_PF_T_Countries();
        }
        public function checkout() { return new Trusteed_PF_T_Checkout($this->posted); }
    }
}

/**
 * Checkout clásico: país de facturación y de envío y método de pago salen de `get_posted_data` (país validado con
 * `country_exists`, método acotado a 64); precio de línea negativo a 0; las
 * líneas se agrupan por producto solo si pasan de 500, y si aún pasan, se aplica la válvula sin conexión.
 */
final class CheckoutEnforcerPostedFieldsTest extends TestCase
{
    private Trusteed_PF_T_Session $session;

    protected function setUp(): void
    {
        $this->session = new Trusteed_PF_T_Session();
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

    private static function client(): object
    {
        return new class('https://api.trusteed.test', 'inst', 'example-secret', new Trusteed_Eval_Result(Trusteed_Eval_Outcome::ALLOW, 'ok', 200, null)) extends Trusteed_Enforcement_Api_Client {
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

    private function go(array $posted, array $items = [], bool $needsPayment = true, ?Trusteed_PF_T_Customer $customer = null, bool $agent = false, ?Trusteed_Snapshot_Client_Woo $snapshot = null): object
    {
        $GLOBALS['trusteed_test_wc'] = new Trusteed_PF_T_WC($this->session, new Trusteed_PF_T_Cart($items, $needsPayment), $posted, $customer ?? new Trusteed_PF_T_Customer());
        if ($agent) {
            $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN, '1');
        }
        $client = self::client();
        (new Trusteed_Checkout_Enforcer($client, 'merchant-pf', '33333333-3333-4333-8333-333333333333', $snapshot, 'enforce', null))->enforce_rules_classic();
        return $client;
    }

    private static function oc(object $client): array
    {
        return $client->payloads[0]['orderContext'];
    }

    private static function item(string $id, int $qty, string $price): array
    {
        return ['product_id' => (int) $id, 'quantity' => $qty, 'data' => new Trusteed_PF_T_Product($price)];
    }

    public function test_uses_the_processed_posted_data_not_the_raw_post(): void
    {
        $_POST = ['billing_country' => 'zz', 'payment_method' => 'raw'];
        $oc = self::oc($this->go(['billing_country' => 'es', 'payment_method' => 'cod']));
        self::assertSame('ES', $oc['billingCountry']);
        self::assertSame('cod', $oc['paymentMethod']);
    }

    public function test_without_a_different_shipping_address_shipping_is_the_billing_country(): void
    {
        $oc = self::oc($this->go(['billing_country' => 'FR', 'ship_to_different_address' => false, 'shipping_country' => 'DE']));
        self::assertSame('FR', $oc['shippingCountry']);
    }

    public function test_with_a_different_shipping_address_its_country_is_used(): void
    {
        $oc = self::oc($this->go(['billing_country' => 'FR', 'ship_to_different_address' => true, 'shipping_country' => 'DE']));
        self::assertSame('FR', $oc['billingCountry']);
        self::assertSame('DE', $oc['shippingCountry']);
    }

    public function test_a_missing_country_falls_back_to_the_customers(): void
    {
        $oc = self::oc($this->go(['payment_method' => 'cod'], [], true, new Trusteed_PF_T_Customer('ES', 'US')));
        self::assertSame('ES', $oc['billingCountry']);
        $oc2 = self::oc($this->go(['ship_to_different_address' => true], [], true, new Trusteed_PF_T_Customer('ES', 'US')));
        self::assertSame('US', $oc2['shippingCountry']);
    }

    public function test_an_invalid_country_is_not_sent(): void
    {
        foreach (['ESP', '1A', 'ZZ', '', 7, null] as $bad) {
            $oc = self::oc($this->go(['billing_country' => $bad, 'ship_to_different_address' => true, 'shipping_country' => $bad]));
            self::assertArrayNotHasKey('billingCountry', $oc, var_export($bad, true));
            self::assertArrayNotHasKey('shippingCountry', $oc, var_export($bad, true));
        }
    }

    public function test_the_payment_method_is_capped_at_64(): void
    {
        $long = str_repeat('x', 100);
        $oc = self::oc($this->go(['payment_method' => $long]));
        self::assertSame(64, strlen($oc['paymentMethod']));
    }

    public function test_non_ascii_characters_of_the_payment_method_become_a_question_mark_before_the_cap(): void
    {
        $emojis = str_repeat("\u{1F600}", 64);
        $oc = self::oc($this->go(['payment_method' => $emojis]));
        self::assertSame(str_repeat('?', 64), $oc['paymentMethod']);

        $oc = self::oc($this->go(['payment_method' => str_repeat("\u{1F600}", 70)]));
        self::assertSame(str_repeat('?', 64), $oc['paymentMethod']);

        $oc = self::oc($this->go(['payment_method' => "caf\u{E9}"]));
        self::assertSame('caf?', $oc['paymentMethod']);
    }

    public function test_a_payment_method_that_is_not_valid_utf8_is_still_ascii_and_capped(): void
    {
        $oc = self::oc($this->go(['payment_method' => "ab\xFF\xFE" . str_repeat('x', 100)]));
        self::assertSame(64, strlen($oc['paymentMethod']));
        self::assertSame(1, preg_match('/^[\x20-\x7E]+$/', $oc['paymentMethod']));
    }

    public function test_the_payment_method_is_sent_whenever_there_is_text_even_with_no_total_yet(): void
    {
        $oc = self::oc($this->go(['payment_method' => 'cod'], [], false));
        self::assertSame('cod', $oc['paymentMethod']);
    }

    public function test_an_empty_payment_method_is_not_sent(): void
    {
        self::assertArrayNotHasKey('paymentMethod', self::oc($this->go(['payment_method' => '  '])));
    }

    public function test_a_non_text_payment_method_is_not_sent(): void
    {
        $oc = self::oc($this->go(['payment_method' => ['x']]));
        self::assertArrayNotHasKey('paymentMethod', $oc);
    }

    public function test_a_negative_line_price_goes_to_zero(): void
    {
        $oc = self::oc($this->go([], [self::item('7', 1, '-5.00')]));
        self::assertSame(0, $oc['lineItems'][0]['priceCents']);
    }

    public function test_up_to_500_lines_are_sent_as_they_are_even_with_a_repeated_product(): void
    {
        $oc = self::oc($this->go([], [self::item('7', 1, '10.00'), self::item('7', 3, '20.00'), self::item('8', 1, '5.00')]));
        self::assertCount(3, $oc['lineItems']);
        self::assertSame(['id' => '7', 'qty' => 3, 'priceCents' => 2000], $oc['lineItems'][1]);
    }

    public function test_over_500_lines_are_grouped_by_product_keeping_the_amount(): void
    {
        $items = [self::item('7', 1, '10.00'), self::item('7', 3, '20.00')];
        for ($i = 1; $i <= 499; $i++) {
            $items[] = self::item((string) (100 + $i), 1, '1.00');
        }
        $oc = self::oc($this->go([], $items));
        self::assertCount(500, $oc['lineItems']);
        self::assertSame(['id' => '7', 'qty' => 4, 'priceCents' => 1750], $oc['lineItems'][0]);
    }

    private static function many_distinct_items(): array
    {
        $items = [];
        for ($i = 1; $i <= 501; $i++) {
            $items[] = self::item((string) $i, 1, '1.00');
        }
        return $items;
    }

    private static function snapshot_with_rules(array $rules): Trusteed_Snapshot_Client_Woo
    {
        return new class('https://api.trusteed.test', 'inst', 'example-secret', $rules) extends Trusteed_Snapshot_Client_Woo {
            private array $fixed_rules;
            public function __construct(string $a, string $b, string $c, array $rules)
            {
                parent::__construct($a, $b, $c);
                $this->fixed_rules = $rules;
            }
            public function get_snapshot_result(string $merchant_id): array
            {
                return ['status' => self::STATUS_OK, 'payload' => ['rules' => $this->fixed_rules, 'agentDidResolver' => []]];
            }
        };
    }

    public function test_more_than_500_distinct_products_are_not_sent_and_without_local_rules_the_person_passes(): void
    {
        $client = $this->go([], self::many_distinct_items());
        self::assertSame([], $client->payloads, 'ni se recorta ni se manda');
    }

    public function test_more_than_500_distinct_products_run_the_offline_safety_valve(): void
    {
        $cap = self::snapshot_with_rules([
            ['ruleCode' => 'R030.simple-controls', 'enabled' => true, 'appliesTo' => 'ALL', 'params' => ['maxAmountCents' => 1000]],
        ]);
        $this->expectException(\Exception::class);
        $this->go([], self::many_distinct_items(), true, null, false, $cap);
    }

    public function test_more_than_500_distinct_products_for_an_agent_apply_the_outage_policy(): void
    {
        $this->expectException(\Exception::class);
        $this->go([], self::many_distinct_items(), true, null, true);
    }

    public function test_exactly_500_products_is_evaluated(): void
    {
        $items = [];
        for ($i = 1; $i <= 500; $i++) {
            $items[] = self::item((string) $i, 1, '1.00');
        }
        self::assertCount(500, self::oc($this->go([], $items))['lineItems']);
    }
}
