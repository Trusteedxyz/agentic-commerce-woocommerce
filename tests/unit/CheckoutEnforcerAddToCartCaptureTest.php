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

if (!class_exists('Trusteed_A2c_T_Session')) {
    final class Trusteed_A2c_T_Session
    {
        public array $data = [];
        public int $saved = 0;
        public function get(string $key) { return $this->data[$key] ?? null; }
        public function set(string $key, $value): void { $this->data[$key] = $value; }
        public function save_data(): void { ++$this->saved; }
    }
}

/**
 * Con «Redirigir a la página del carrito» WooCommerce redirige al añadir: las señales del enlace de producto del
 * agente se guardan en wp_loaded (antes del 20 de WooCommerce), sin tocar a quien compra sin ellas.
 */
final class CheckoutEnforcerAddToCartCaptureTest extends TestCase
{
    private Trusteed_A2c_T_Session $session;

    protected function setUp(): void
    {
        $this->session = new Trusteed_A2c_T_Session();
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => $this->session];
        $_GET = [];
    }

    protected function tearDown(): void
    {
        unset($GLOBALS['trusteed_test_wc']);
        $_GET = [];
    }

    private function enforcer(): Trusteed_Checkout_Enforcer
    {
        return new Trusteed_Checkout_Enforcer(new Trusteed_Enforcement_Api_Client('https://api.trusteed.test', 'inst', 'example-secret'), 'merchant-a2c', 'inst', null, 'enforce', null);
    }

    public function test_it_is_hooked_on_wp_loaded_before_woocommerce_adds_to_cart(): void
    {
        $src = (string) file_get_contents(__DIR__ . '/../../includes/class-checkout-enforcer.php');
        self::assertStringContainsString("add_action( 'wp_loaded', array( \$this, 'capture_agent_session_on_add_to_cart' ), 19 )", $src, 'WooCommerce añade y redirige en wp_loaded, 20');
    }

    public function test_the_origin_did_and_token_of_a_product_link_reach_the_session(): void
    {
        $_GET['add-to-cart'] = '12';
        $_GET[Trusteed_Cart_Bridge::ORIGIN_PARAM] = 'mcp';
        $_GET[Trusteed_Cart_Bridge::AGENT_ID_PARAM] = 'did:web:agent.example.com';
        $_GET[Trusteed_Cart_Bridge::AGENT_TOKEN_PARAM] = 'aaa.bbb.ccc';
        $this->enforcer()->capture_agent_session_on_add_to_cart();
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN));
        self::assertSame('did:web:agent.example.com', $this->session->get(Trusteed_Cart_Bridge::SESSION_AGENT_ID));
        self::assertGreaterThanOrEqual(1, $this->session->saved, 'se guarda antes de que WooCommerce redirija');
    }

    public function test_nothing_happens_without_add_to_cart_or_without_agent_params(): void
    {
        $_GET[Trusteed_Cart_Bridge::ORIGIN_PARAM] = 'mcp';
        $this->enforcer()->capture_agent_session_on_add_to_cart();
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'sin add-to-cart no es este camino');
        $_GET = ['add-to-cart' => '12'];
        $this->enforcer()->capture_agent_session_on_add_to_cart();
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'una persona no se marca');
        self::assertSame(0, $this->session->saved);
    }
}
