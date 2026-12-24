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

if (!class_exists('Trusteed_DC_T_Session')) {
    final class Trusteed_DC_T_Session
    {
        public array $data = [];
        public function get(string $key) { return $this->data[$key] ?? null; }
        public function set(string $key, $value): void { $this->data[$key] = $value; }
        public function save_data(): void {}
    }

    /** Pedido de bloques: devuelve los códigos como WooCommerce, una LISTA de textos. */
    final class Trusteed_DC_T_Order
    {
        public array $meta = [];
        public function __construct(private array $coupons = []) {}
        public function get_id(): int { return 0; }
        public function get_currency(): string { return 'EUR'; }
        public function get_total() { return '50.00'; }
        public function get_items(): array { return []; }
        public function get_coupon_codes(): array { return $this->coupons; }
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

    /**
     * Carrito clásico. `get_applied_coupons()` devuelve una LISTA de códigos, igual que WooCommerce
     * (`array( 'promo10', 'verano' )`).
     */
    final class Trusteed_DC_T_Cart
    {
        public function __construct(private array $coupons = []) {}
        public function get_total($ctx = 'view') { return '50.00'; }
        public function get_cart(): array { return []; }
        public function get_cart_contents_count(): int { return 0; }
        public function get_applied_coupons(): array { return $this->coupons; }
    }
}

/**
 * `discountCodes` que el plugin manda a `/v1/rules/evaluate`: los CÓDIGOS aplicados, como textos, con el tope del
 * servidor (50), tanto en el checkout clásico como en el de bloques.
 * Contrato: la petición generada coincide con `tests/fixtures/evaluate-request-contract.json`, que el servidor
 * valida contra su esquema real (`rules-evaluate-plugin-contract-2026-12-24.test.ts`).
 */
final class CheckoutEnforcerDiscountCodesTest extends TestCase
{
    private const FIXTURE = __DIR__ . '/../fixtures/evaluate-request-contract.json';

    private Trusteed_DC_T_Session $session;

    protected function setUp(): void
    {
        $this->session = new Trusteed_DC_T_Session();
        $GLOBALS['__amcp_did_action'] = [];
        Stub_Captured_Hooks_Registry::$hooks = [];
        $_GET = [];
        $_POST = [];
    }

    protected function tearDown(): void
    {
        unset($GLOBALS['trusteed_test_wc'], $GLOBALS['__amcp_did_action']);
        Stub_Captured_Hooks_Registry::$hooks = [];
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

    private function classic(array $coupons): array
    {
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => $this->session, 'cart' => new Trusteed_DC_T_Cart($coupons)];
        $client = self::client();
        (new Trusteed_Checkout_Enforcer($client, 'merchant-dc', '33333333-3333-4333-8333-333333333333', null, 'enforce', null))->enforce_rules_classic();
        return $client->payloads[0];
    }

    private function blocks(array $coupons): array
    {
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => $this->session, 'cart' => new Trusteed_DC_T_Cart()];
        $client = self::client();
        (new Trusteed_Checkout_Enforcer($client, 'merchant-dc', '33333333-3333-4333-8333-333333333333', null, 'enforce', null))->enforce_rules_blocks(new Trusteed_DC_T_Order($coupons), null);
        return $client->payloads[0];
    }

    private static function codes(array $payload): array
    {
        return $payload['orderContext']['discountCodes'];
    }

    public function test_the_cart_double_returns_a_list_like_woocommerce(): void
    {
        $cart = new Trusteed_DC_T_Cart(['promo10', 'verano']);
        self::assertTrue(array_is_list($cart->get_applied_coupons()));
    }

    public function test_classic_sends_the_real_codes_not_their_indexes(): void
    {
        self::assertSame(['promo10', 'verano'], self::codes($this->classic(['promo10', 'verano'])));
    }

    public function test_classic_without_coupons_sends_an_empty_list(): void
    {
        self::assertSame([], self::codes($this->classic([])));
    }

    public function test_blocks_sends_the_real_codes(): void
    {
        self::assertSame(['promo10', 'verano'], self::codes($this->blocks(['promo10', 'verano'])));
    }

    public function test_both_paths_cap_at_fifty_like_the_server(): void
    {
        $many = array_map(static fn(int $i): string => 'c' . $i, range(1, 60));
        self::assertCount(50, self::codes($this->classic($many)));
        self::assertCount(50, self::codes($this->blocks($many)));
        self::assertSame('c1', self::codes($this->classic($many))[0]);
    }

    public function test_both_paths_send_only_clean_unique_texts(): void
    {
        $dirty = ['  promo10  ', '', 'promo10', 7, null, ['x'], 'verano'];
        self::assertSame(['promo10', '7', 'verano'], self::codes($this->classic($dirty)));
        self::assertSame(['promo10', '7', 'verano'], self::codes($this->blocks($dirty)));
    }

    public function test_every_code_is_a_string_and_the_list_is_a_json_array(): void
    {
        foreach ([$this->classic(['promo10', 'verano']), $this->blocks(['promo10', 'verano'])] as $p) {
            foreach (self::codes($p) as $c) {
                self::assertIsString($c);
            }
            self::assertStringStartsWith('[', json_encode(self::codes($p)));
        }
    }

    /** @return array<string, object> */
    private function contract_cases(): array
    {
        $cases = [
            'classic_with_coupon'    => $this->classic(['promo10', 'verano']),
            'classic_without_coupon' => $this->classic([]),
            'blocks_with_coupon'     => $this->blocks(['promo10', 'verano']),
            'blocks_without_coupon'  => $this->blocks([]),
        ];
        foreach ($cases as $name => $payload) {
            $payload['timestamp'] = '2026-12-24T10:00:00+00:00';
            // Lo mismo que hace Trusteed_Enforcement_Api_Client::evaluate() antes de firmar: `[]` -> `{}`.
            if (isset($payload['orderContext']['cartAttributes']) && [] === $payload['orderContext']['cartAttributes']) {
                $payload['orderContext']['cartAttributes'] = new \stdClass();
            }
            $cases[$name] = json_decode((string) json_encode($payload));
        }
        return $cases;
    }

    public function test_the_request_matches_the_contract_fixture_the_server_validates(): void
    {
        $cases = $this->contract_cases();
        if (false !== getenv('AMCP_WRITE_CONTRACT_FIXTURE')) {
            file_put_contents(self::FIXTURE, json_encode($cases, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
        }
        $fixture = json_decode((string) file_get_contents(self::FIXTURE));
        self::assertEquals((object) $cases, $fixture, 'la petición del plugin cambió: regenerar la fixture y revisar el esquema del servidor');
    }
}
