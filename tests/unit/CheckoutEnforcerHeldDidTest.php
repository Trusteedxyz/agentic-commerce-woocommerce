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

if (!class_exists('Trusteed_Test_Wc_Session')) {
    final class Trusteed_Test_Wc_Session
    {
        public array $data = [];
        public function get(string $key) { return $this->data[$key] ?? null; }
        public function set(string $key, $value): void { $this->data[$key] = $value; }
        public function save_data(): void {}
    }
}

if (!class_exists('WC_Order')) {
    class WC_Order
    {
        /** @var array<string,string> */
        public array $meta = [];
        public function update_meta_data(string $key, string $value): void { $this->meta[$key] = $value; }
        public function save_meta_data(): void {}
    }
}

final class Trusteed_Held_Cart
{
    public int $id = 0;
    public function get_total($ctx = 'view') { return '50.00'; }
    public function get_cart(): array { return []; }
    public function get_cart_contents_count(): int { return 0; }
    public function get_applied_coupons(): array { return []; }
}

final class Trusteed_Held_Request
{
    public function get_json_params(): array { return []; }
    public function get_param(string $key) { return null; }
}

final class Trusteed_Held_Order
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

/**
 * Tras un rechazo R043 el DID VERIFICADO (nunca el declarado, nunca el token) queda en la sesión del servidor y el
 * reintento viaja como ese agente. Caduca a los 30 min, solo evalúa (no atribuye ni toca el uso único del token) y
 * un ALLOW limpio lo borra. También cubre la marca por firma de navegador en `enforce` sin marca previa, el aviso de
 * nonce no consumido en el reintento y el log de la ruta de pedidos de la API.
 */
final class CheckoutEnforcerHeldDidTest extends TestCase
{
    private const MERCHANT = 'merchant-held';
    private const DID_A    = 'did:web:agent-a.example.com';
    private const DID_B    = 'did:web:agent-b.example.com';
    private const HITL     = ['rule_code' => 'R043.agent-checkout-approval-required', 'reason' => 'needs approval', 'evaluation_id' => 'ev-1'];

    private static string $privA;
    private static string $pubA;
    private static string $privB;
    private static string $pubB;

    private Trusteed_Test_Wc_Session $session;
    private object $client;
    private int $jtiSeq = 0;
    private string $errorLog = '';

    public static function setUpBeforeClass(): void
    {
        if (!extension_loaded('sodium')) {
            self::markTestSkipped('ext-sodium is required');
        }
        $a = sodium_crypto_sign_keypair();
        self::$privA = sodium_crypto_sign_secretkey($a);
        self::$pubA  = sodium_crypto_sign_publickey($a);
        $b = sodium_crypto_sign_keypair();
        self::$privB = sodium_crypto_sign_secretkey($b);
        self::$pubB  = sodium_crypto_sign_publickey($b);
    }

    protected function setUp(): void
    {
        $this->session = new Trusteed_Test_Wc_Session();
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => $this->session, 'cart' => new Trusteed_Held_Cart()];
        Stub_Captured_Hooks_Registry::$hooks = [];
        Trusteed_Classic_Meta_Persister::reset_for_tests();
        $this->client = self::client();
        $GLOBALS['__amcp_wp_remote_post_calls']    = 0;
        $GLOBALS['__amcp_wp_remote_post_response'] = null;
        $_POST = [];
        $_GET  = [];
        $this->errorLog = (string) tempnam(sys_get_temp_dir(), 'held-log');
        ini_set('error_log', $this->errorLog);
    }

    protected function tearDown(): void
    {
        ini_restore('error_log');
        @unlink($this->errorLog);
        unset($GLOBALS['trusteed_test_wc'], $GLOBALS['trusteed_test_is_checkout']);
        $GLOBALS['__amcp_wp_remote_post_response'] = null;
        foreach (['HTTP_SIGNATURE', 'HTTP_SIGNATURE_INPUT', 'HTTP_SIGNATURE_AGENT', 'HTTP_CONTENT_TYPE'] as $k) {
            unset($_SERVER[$k]);
        }
        Stub_Captured_Hooks_Registry::$hooks = [];
    }

    // ── DID retenido ────────────────────────────────────────────────────────

    /** Rechazo R043 de un agente con token válido; deja el DID verificado en la sesión y devuelve el enforcer. */
    private function rejectedAgent(): Trusteed_Checkout_Enforcer
    {
        $this->client->eval = new Trusteed_Eval_Result(Trusteed_Eval_Outcome::BLOCK, 'ok', 200, self::HITL);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, self::DID_A);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_TOKEN, $this->token(self::DID_A, self::$privA));
        $e = $this->enforcer();
        try {
            $e->enforce_rules_blocks(new Trusteed_Held_Order(), new Trusteed_Held_Request());
            self::fail('R043 debía rechazar');
        } catch (\Throwable $t) {
            self::assertStringContainsString('We could not complete your order right now', $t->getMessage());
        }
        return $e;
    }

    public function test_after_an_r043_rejection_only_the_verified_did_stays_in_the_session_never_the_token(): void
    {
        $this->rejectedAgent();
        self::assertSame(self::DID_A, $this->session->get(Trusteed_Checkout_Enforcer::SESSION_HELD_DID));
        self::assertEqualsWithDelta(time(), (int) $this->session->get(Trusteed_Checkout_Enforcer::SESSION_HELD_AT), 5);
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENT_TOKEN), 'el token no se guarda');
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENT_ID));
    }

    public function test_a_declared_only_did_is_never_held(): void
    {
        $this->client->eval = new Trusteed_Eval_Result(Trusteed_Eval_Outcome::BLOCK, 'ok', 200, self::HITL);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, self::DID_A);
        try {
            $this->enforcer()->enforce_rules_blocks(new Trusteed_Held_Order(), new Trusteed_Held_Request());
        } catch (\Throwable $t) {
            // rechazo esperado
        }
        self::assertNull($this->session->get(Trusteed_Checkout_Enforcer::SESSION_HELD_DID), 'un DID sólo declarado no se retiene');
    }

    public function test_the_retry_travels_as_the_held_did_without_a_token_without_attribution_and_without_a_new_nonce(): void
    {
        $e = $this->rejectedAgent();
        self::assertCount(1, $this->client->nonces);
        $this->client->eval = new Trusteed_Eval_Result(Trusteed_Eval_Outcome::ALLOW, 'ok', 200);
        $order = new Trusteed_Held_Order();
        $e->enforce_rules_blocks($order, new Trusteed_Held_Request());
        self::assertSame(self::DID_A, $this->client->payloads[1]['agentId'], 'el reintento se evalúa como el agente identificado');
        self::assertCount(1, $this->client->nonces, 'el DID retenido no es un token: no consume ni salta el uso único');
        self::assertArrayNotHasKey('_trusteed_agent_did', $order->meta, 'solo evalúa: no atribuye el pedido');
        self::assertNull($this->session->get(Trusteed_Checkout_Enforcer::SESSION_HELD_DID), 'un ALLOW limpio lo borra');
        self::assertNull($this->session->get(Trusteed_Checkout_Enforcer::SESSION_HELD_AT));
    }

    public function test_the_retry_with_the_held_did_carries_the_nonce_unavailable_notice_but_the_first_attempt_does_not(): void
    {
        $e = $this->rejectedAgent();
        self::assertArrayNotHasKey('_agent_token_nonce_unavailable', $this->client->payloads[0]['orderContext']['cartAttributes'] ?? [], 'el 1.º intento aceptó el nonce');
        $this->client->eval = new Trusteed_Eval_Result(Trusteed_Eval_Outcome::ALLOW, 'ok', 200);
        $e->enforce_rules_blocks(new Trusteed_Held_Order(), new Trusteed_Held_Request());
        self::assertSame('true', $this->client->payloads[1]['orderContext']['cartAttributes']['_agent_token_nonce_unavailable'] ?? null, 'el servidor ignora la lista de permitidos como en el 1.º intento');
    }

    public function test_the_held_did_is_asked_again_while_the_rule_still_holds_it(): void
    {
        $e = $this->rejectedAgent();
        try {
            $e->enforce_rules_blocks(new Trusteed_Held_Order(), new Trusteed_Held_Request());
            self::fail('el reintento con la regla vigente debía rechazarse otra vez');
        } catch (\Throwable $t) {
            self::assertStringContainsString('We could not complete your order right now', $t->getMessage());
        }
        self::assertSame(self::DID_A, $this->client->payloads[1]['agentId']);
        self::assertSame(self::DID_A, $this->session->get(Trusteed_Checkout_Enforcer::SESSION_HELD_DID));
    }

    public function test_the_held_did_expires_after_thirty_minutes(): void
    {
        $e = $this->rejectedAgent();
        $this->session->set(Trusteed_Checkout_Enforcer::SESSION_HELD_AT, time() - Trusteed_Checkout_Enforcer::HELD_DID_TTL - 5);
        $this->client->eval = new Trusteed_Eval_Result(Trusteed_Eval_Outcome::ALLOW, 'ok', 200);
        $e->enforce_rules_blocks(new Trusteed_Held_Order(), new Trusteed_Held_Request());
        self::assertNull($this->client->payloads[1]['agentId'], 'caducado: ya no viaja');
        self::assertArrayNotHasKey('_agent_token_nonce_unavailable', $this->client->payloads[1]['orderContext']['cartAttributes'] ?? []);
        self::assertSame(1800, Trusteed_Checkout_Enforcer::HELD_DID_TTL);
    }

    public function test_a_new_valid_token_wins_over_the_held_did_and_carries_no_nonce_notice(): void
    {
        $e = $this->rejectedAgent();
        $this->client->eval = new Trusteed_Eval_Result(Trusteed_Eval_Outcome::ALLOW, 'ok', 200);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_ID, self::DID_B);
        $this->session->set(Trusteed_Cart_Bridge::SESSION_AGENT_TOKEN, $this->token(self::DID_B, self::$privB));
        $e->enforce_rules_blocks(new Trusteed_Held_Order(), new Trusteed_Held_Request());
        self::assertSame(self::DID_B, $this->client->payloads[1]['agentId']);
        self::assertCount(2, $this->client->nonces, 'el token nuevo sí consume su propio uso único');
        self::assertArrayNotHasKey('_agent_token_nonce_unavailable', $this->client->payloads[1]['orderContext']['cartAttributes'] ?? [], 'un token aceptado no lleva el aviso');
    }

    // ── Marca por firma de navegador en `enforce`, sin marca previa ─────────

    private function sign_request(): void
    {
        $_SERVER['HTTP_SIGNATURE_INPUT'] = 'sig1=("@method" "@authority" "content-type");created=1;keyid="k1";tag="web-bot-auth"';
        $_SERVER['HTTP_SIGNATURE']       = 'sig1=:YWJj:';
        $_SERVER['HTTP_SIGNATURE_AGENT'] = '"https://agent.example"';
        $_SERVER['HTTP_CONTENT_TYPE']        = 'text/plain';
        $_SERVER['HTTP_HOST']            = 'shop.example.com';
        $_SERVER['REQUEST_METHOD']       = 'POST';
        $_SERVER['REQUEST_URI']          = '/wp-json/wc/store/v1/checkout';
        $_SERVER['HTTPS']                = 'on';
        $GLOBALS['__amcp_wp_remote_post_response'] = [
            'response' => ['code' => 200],
            'body'     => json_encode(['verified' => true, 'verificationStatus' => 'verified', 'provider' => 'openai', 'keyId' => 'key-123']),
        ];
    }

    private function browser_blocks(string $mode): void
    {
        $sig = new Trusteed_Browser_Agent_Signature('https://api.trusteed.test/api', 'merchant-1', 'embed-secret', $mode, 'https://shop.example.com');
        $this->client->eval = new Trusteed_Eval_Result(Trusteed_Eval_Outcome::BLOCK, 'ok', 200);
        $e = new Trusteed_Checkout_Enforcer($this->client, 'merchant-1', 'inst', null, 'enforce', null, $sig);
        try {
            $e->enforce_rules_blocks(new Trusteed_Held_Order(), new Trusteed_Held_Request());
        } catch (\Throwable $t) {
            // rechazo esperado
        }
    }

    public function test_a_signed_browser_agent_in_enforce_without_a_prior_mark_keeps_the_mark_after_a_block(): void
    {
        $this->sign_request();
        $this->browser_blocks('enforce');
        self::assertSame('agentic_endpoint', $this->client->payloads[0]['endpointClass'] ?? null);
        self::assertTrue(Trusteed_Agent_Mark::is_active($this->session, Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN), 'la marca sigue la clasificación FINAL, con la firma incluida');
    }

    public function test_a_signed_request_in_observe_does_not_make_the_buyer_an_agent_so_no_mark(): void
    {
        $this->sign_request();
        $this->browser_blocks('observe');
        self::assertArrayNotHasKey('endpointClass', $this->client->payloads[0]);
        self::assertNull($this->session->get(Trusteed_Cart_Bridge::SESSION_AGENTIC_ORIGIN));
    }

    // ── Log de la ruta de pedidos de la API ─────────────────────────────────

    public function test_orders_api_path_logs_when_it_ignores_r043_without_buyer_data(): void
    {
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => null, 'cart' => null];
        $this->client->eval = new Trusteed_Eval_Result(Trusteed_Eval_Outcome::BLOCK, 'ok', 200, self::HITL);
        $order = new Trusteed_Held_Order();
        $order->meta['billing_email'] = 'ana@example.test';
        $d = (new Trusteed_Checkout_Enforcer($this->client, self::MERCHANT, 'inst', null, 'enforce', null))->evaluate_order_for_agent_api($order, self::DID_A);
        self::assertSame('ALLOW', $d);
        $log = (string) file_get_contents($this->errorLog);
        self::assertStringContainsString('[amcp.r043_ignored_on_orders_api]', $log);
        self::assertStringNotContainsString('ana@example.test', $log);
        self::assertStringNotContainsString(self::DID_A, $log);
    }

    public function test_orders_api_path_does_not_log_without_an_approval_request(): void
    {
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => null, 'cart' => null];
        (new Trusteed_Checkout_Enforcer($this->client, self::MERCHANT, 'inst', null, 'enforce', null))->evaluate_order_for_agent_api(new Trusteed_Held_Order(), self::DID_A);
        self::assertStringNotContainsString('r043_ignored', (string) file_get_contents($this->errorLog));
    }

    // ── Ayudas ──────────────────────────────────────────────────────────────

    private function enforcer(): Trusteed_Checkout_Enforcer
    {
        return new Trusteed_Checkout_Enforcer($this->client, self::MERCHANT, 'inst', self::snapshot(), 'enforce', null);
    }

    private static function client(): object
    {
        return new class('https://api.trusteed.test', 'inst', 'example-secret') extends Trusteed_Enforcement_Api_Client {
            public array $payloads = [];
            public array $nonces = [];
            public Trusteed_Eval_Result $eval;
            public function __construct(string $a, string $b, string $c)
            {
                parent::__construct($a, $b, $c);
                $this->eval = new Trusteed_Eval_Result(Trusteed_Eval_Outcome::ALLOW, 'ok', 200);
            }
            public function evaluate(array $payload): Trusteed_Eval_Result
            {
                $this->payloads[] = $payload;
                return $this->eval;
            }
            public function consume_nonce(string $merchant_id, string $agent_did, string $jti, int $exp): Trusteed_Nonce_Result
            {
                $this->nonces[] = [$merchant_id, $agent_did, $jti];
                return new Trusteed_Nonce_Result(Trusteed_Nonce_Outcome::ACCEPTED, 'ok', 200);
            }
        };
    }

    private static function snapshot(): Trusteed_Snapshot_Client_Woo
    {
        $resolver = [
            ['did' => self::DID_A, 'publicKeyJwk' => ['kty' => 'OKP', 'crv' => 'Ed25519', 'x' => self::b64(self::$pubA)]],
            ['did' => self::DID_B, 'publicKeyJwk' => ['kty' => 'OKP', 'crv' => 'Ed25519', 'x' => self::b64(self::$pubB)]],
        ];
        return new class('https://api.trusteed.test', 'inst', 'example-secret', $resolver) extends Trusteed_Snapshot_Client_Woo {
            private array $resolver;
            public function __construct(string $a, string $b, string $c, array $resolver)
            {
                parent::__construct($a, $b, $c);
                $this->resolver = $resolver;
            }
            public function get_snapshot_result(string $merchant_id): array
            {
                return ['status' => self::STATUS_OK, 'payload' => ['rules' => [], 'agentDidResolver' => $this->resolver]];
            }
        };
    }

    private function token(string $did, string $priv): string
    {
        $this->jtiSeq++;
        $h = self::b64((string) json_encode(['alg' => 'EdDSA', 'typ' => 'trusteed-agent-token+jwt', 'kid' => $did . '#key-1']));
        $p = self::b64((string) json_encode([
            'iss' => $did, 'aud' => 'trusteed', 'merchantId' => self::MERCHANT,
            'iat' => time(), 'exp' => time() + 300, 'jti' => 'jtiHeldToken' . str_pad((string) $this->jtiSeq, 12, '0', STR_PAD_LEFT),
        ]));
        return $h . '.' . $p . '.' . self::b64(sodium_crypto_sign_detached($h . '.' . $p, $priv));
    }

    private static function b64(string $raw): string
    {
        return rtrim(strtr(base64_encode($raw), '+/', '-_'), '=');
    }
}
