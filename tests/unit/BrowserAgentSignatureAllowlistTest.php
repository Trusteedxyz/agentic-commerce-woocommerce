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

/**
 * Lista CERRADA de lo que se envía a la API de verificación. Lo que cubre la firma y no está en la lista: no se
 * envía nada y queda `unverified` (sin error). La query solo viaja si la firma la cubre y no lleva datos sensibles.
 * Y una firma Ed25519 real, generada aquí, sigue pudiéndose verificar con lo que el plugin envía.
 */
if (!function_exists('did_action')) {
    function did_action(string $hook): int
    {
        return (int) ($GLOBALS['__amcp_did_action'][$hook] ?? 0);
    }
}
if (!function_exists('is_account_page')) {
    function is_account_page(): bool
    {
        return !empty($GLOBALS['__amcp_wc_private_page']);
    }
}
if (!function_exists('is_wc_endpoint_url')) {
    function is_wc_endpoint_url(): bool
    {
        return !empty($GLOBALS['__amcp_wc_private_page']);
    }
}
if (!function_exists('wp_doing_ajax')) {
    function wp_doing_ajax(): bool
    {
        return !empty($GLOBALS['__amcp_doing_ajax']);
    }
}

final class BrowserAgentSignatureAllowlistTest extends TestCase
{
    private const ORIGIN = 'https://shop.example.com';

    private string $priv;
    private string $pub;

    protected function setUp(): void
    {
        $kp         = sodium_crypto_sign_keypair();
        $this->priv = sodium_crypto_sign_secretkey($kp);
        $this->pub  = sodium_crypto_sign_publickey($kp);
        $GLOBALS['trusteed_test_wc'] = (object) ['session' => new Trusteed_Test_Wc_Session(), 'cart' => null];
        $GLOBALS['__amcp_wp_remote_post_calls']    = 0;
        $GLOBALS['__amcp_wp_remote_post_last_args'] = null;
        $GLOBALS['__amcp_wp_remote_post_response'] = [
            'response' => ['code' => 200],
            'body'     => json_encode(['verified' => true, 'verificationStatus' => 'verified', 'provider' => 'openai', 'keyId' => 'k1']),
        ];
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $_SERVER['HTTP_HOST']      = 'shop.example.com';
        $_SERVER['REQUEST_URI']    = '/wp-json/wc/store/v1/checkout';
    }

    protected function tearDown(): void
    {
        unset($GLOBALS['trusteed_test_wc']);
        $GLOBALS['__amcp_wp_remote_post_response'] = null;
        foreach (['HTTP_SIGNATURE', 'HTTP_SIGNATURE_INPUT', 'HTTP_SIGNATURE_AGENT', 'HTTP_CONTENT_DIGEST', 'HTTP_CONTENT_TYPE', 'CONTENT_TYPE', 'HTTP_CONTENT_LENGTH', 'HTTP_COOKIE', 'HTTP_X_WP_NONCE', 'HTTP_USER_AGENT', 'HTTP_ACCEPT'] as $k) {
            unset($_SERVER[$k]);
        }
    }

    private function sig(): Trusteed_Browser_Agent_Signature
    {
        return new Trusteed_Browser_Agent_Signature('https://api.trusteed.test/api', 'merchant-1', 'embed-secret', 'enforce', self::ORIGIN);
    }

    /** @return array<string,mixed>|null cuerpo enviado a la API, o null si no hubo llamada */
    private function resolve_and_get_sent(?array &$result = null): ?array
    {
        $result = $this->sig()->resolve(Trusteed_Browser_Agent_Signature::read_request());
        $args   = $GLOBALS['__amcp_wp_remote_post_last_args'] ?? null;
        return 0 === $GLOBALS['__amcp_wp_remote_post_calls'] || null === $args ? null : json_decode($args['body'], true);
    }

    private function set_signature(string $input, string $agent = '"https://agent.example"'): void
    {
        $_SERVER['HTTP_SIGNATURE_INPUT'] = $input;
        $_SERVER['HTTP_SIGNATURE']       = 'sig1=:YWJj:';
        $_SERVER['HTTP_SIGNATURE_AGENT'] = $agent;
    }

    public function test_covering_a_header_outside_the_closed_list_sends_nothing_and_stays_unverified(): void
    {
        foreach (['"x-custom"', '"cookie"', '"authorization"', '"user-agent"', '"accept"', '"@query-param";name="x"', '"@scheme"', '"@request-target"'] as $component) {
            $GLOBALS['__amcp_wp_remote_post_calls'] = 0;
            $this->set_signature('sig1=("@authority" ' . $component . ');keyid="k1"');
            $_SERVER['HTTP_COOKIE'] = 'wordpress_logged_in=secret';
            $sent = $this->resolve_and_get_sent($result);
            self::assertNull($sent, $component . ': no se llama a la API');
            self::assertSame('unverified', $result['status'], $component);
            self::assertSame('', $result['agentId']);
        }
    }

    public function test_one_label_outside_the_list_is_enough_to_send_nothing(): void
    {
        $this->set_signature('sig1=("@authority" "signature-agent"), sig2=("@authority" "x-custom")');
        $_SERVER['HTTP_SIGNATURE'] = 'sig1=:YWJj:, sig2=:ZGVm:';
        self::assertNull($this->resolve_and_get_sent($result));
        self::assertSame('unverified', $result['status']);
    }

    public function test_only_the_closed_list_of_headers_is_forwarded_when_covered(): void
    {
        $this->set_signature('sig1=("@method" "@authority" "@path" "content-type" "content-length" "signature-agent");keyid="k1"');
        $_SERVER['HTTP_CONTENT_TYPE']   = 'application/json';
        $_SERVER['HTTP_CONTENT_LENGTH'] = '12';
        $_SERVER['HTTP_CONTENT_DIGEST'] = 'sha-256=:abc=:';
        $_SERVER['HTTP_COOKIE']         = 'wordpress_logged_in=secret';
        $_SERVER['HTTP_X_WP_NONCE']     = 'nonce';
        $sent = $this->resolve_and_get_sent();
        self::assertEqualsCanonicalizing(['signature', 'signature-input', 'signature-agent', 'content-type', 'content-length', 'host'], array_keys($sent['headers']));
        self::assertStringNotContainsString('secret', (string) json_encode($sent));
        self::assertArrayNotHasKey('content-digest', $sent['headers'], 'el digest sin cuerpo haria responder spoofed a un agente legitimo');
    }

    public function test_an_uncovered_header_present_in_the_request_is_not_forwarded(): void
    {
        $this->set_signature('sig1=("@authority" "signature-agent");keyid="k1"');
        $_SERVER['HTTP_CONTENT_TYPE'] = 'application/json';
        $sent = $this->resolve_and_get_sent();
        self::assertArrayNotHasKey('content-type', $sent['headers']);
    }

    // ── Query ───────────────────────────────────────────────────────────────

    public function test_the_path_and_query_are_not_sent_when_the_signature_does_not_cover_them(): void
    {
        $_SERVER['REQUEST_URI'] = '/checkout/order-received/55/?key=wc_order_abc&billing_email=a%40b.com';
        $this->set_signature('sig1=("@method" "@authority" "signature-agent")');
        self::assertSame(self::ORIGIN . '/', $this->resolve_and_get_sent()['url']);
    }

    public function test_the_query_is_not_sent_when_only_the_path_is_covered(): void
    {
        $_SERVER['REQUEST_URI'] = '/shop/?phone=600123123';
        $this->set_signature('sig1=("@method" "@authority" "@path" "signature-agent")');
        self::assertSame(self::ORIGIN . '/shop/', $this->resolve_and_get_sent()['url']);
    }

    public function test_a_covered_query_with_listed_parameters_is_sent(): void
    {
        $_SERVER['REQUEST_URI'] = '/shop/?paged=2&orderby=price&utm_source=news&add-to-cart=12&quantity=2&wc-ajax=get_refreshed_fragments&_locale=user';
        $this->set_signature('sig1=("@method" "@target-uri" "signature-agent")');
        self::assertSame(self::ORIGIN . '/shop/?paged=2&orderby=price&utm_source=news&add-to-cart=12&quantity=2&wc-ajax=get_refreshed_fragments&_locale=user', $this->resolve_and_get_sent()['url']);
        $GLOBALS['__amcp_wp_remote_post_calls'] = 0;
        $this->set_signature('sig1=("@method" "@authority" "@query" "signature-agent");keyid="k2"');
        self::assertStringEndsWith('/?paged=2&orderby=price&utm_source=news&add-to-cart=12&quantity=2&wc-ajax=get_refreshed_fragments&_locale=user', $this->resolve_and_get_sent()['url']);
    }

    public function test_any_parameter_outside_the_closed_list_or_with_a_value_outside_the_pattern_sends_nothing(): void
    {
        foreach (['phone=600123123', 'billing_first_name=Ana&dni=12345678Z', 'email=a%2540b.com', 'email=a%40b.com', 'x=ana@example.com', 's=zapatos', 'key=wc_order_abc123', '_wpnonce=abcd', 'order=55', 'token=xyz', 'paged=2&phone=1', 'paged=a%20b', 'paged=' . str_repeat('a', 65), 'utm_=x', 'UTM_source=x', '&paged=2', 'paged=2&&orderby=x', 'utm_source=600111222', 'utm_medium=_x'] as $q) {
            $GLOBALS['__amcp_wp_remote_post_calls'] = 0;
            $_SERVER['REQUEST_URI'] = '/shop/?' . $q;
            $this->set_signature('sig1=("@method" "@target-uri" "signature-agent");keyid="' . md5($q) . '"');
            self::assertNull($this->resolve_and_get_sent($result), $q);
            self::assertSame('unverified', $result['status'], $q);
        }
    }

    public function test_a_covered_path_with_an_email_an_order_or_a_key_sends_nothing(): void
    {
        foreach (['/checkout/order-received/123/', '/checkout/order-pay/55/', '/my-account/view-order/9/', '/page/ana@example.com/', '/page/ana%40example.com/', '/p/wc_order_abc123/', '/p/eyJhbGciOiJFZERTQSJ9/', '/p/' . str_repeat('a', 30) . '/', '/p/a%2540b/', '/p/<x>/', '/mi-cuenta/ver-pedido/123/', '/finalizar-compra/pedido-recibido/123/', '/pagina/600111222/'] as $path) {
            $GLOBALS['__amcp_wp_remote_post_calls'] = 0;
            $_SERVER['REQUEST_URI'] = $path;
            $this->set_signature('sig1=("@method" "@authority" "@path" "signature-agent");keyid="' . md5($path) . '"');
            self::assertNull($this->resolve_and_get_sent($result), $path);
            self::assertSame('unverified', $result['status'], $path);
        }
    }

    public function test_a_woocommerce_account_or_endpoint_page_sends_no_path_whatever_its_translated_address_but_not_in_rest_or_ajax(): void
    {
        $GLOBALS['__amcp_did_action']['wp'] = 1;
        $GLOBALS['__amcp_wc_private_page'] = true;
        $_SERVER['REQUEST_URI'] = '/tienda-rara/pagar-aqui/';
        $this->set_signature('sig1=("@method" "@authority" "@path" "signature-agent");keyid="wc1"');
        self::assertNull($this->resolve_and_get_sent($result), 'pagina de cuenta o paso del pedido con direccion traducida');
        self::assertSame('unverified', $result['status']);
        // En una peticion REST la consulta no esta resuelta: las funciones no valen y manda la lista cerrada.
        $GLOBALS['__amcp_wp_remote_post_calls'] = 0;
        $GLOBALS['__amcp_doing_ajax'] = true;
        $this->set_signature('sig1=("@method" "@authority" "@path" "signature-agent");keyid="wc2"');
        self::assertSame(self::ORIGIN . '/tienda-rara/pagar-aqui/', $this->resolve_and_get_sent()['url']);
        $GLOBALS['__amcp_doing_ajax'] = false;
        $GLOBALS['__amcp_wc_private_page'] = false;
        $GLOBALS['__amcp_did_action']['wp'] = 0;
    }

    public function test_a_signature_that_covers_content_digest_is_unverified_without_a_call(): void
    {
        $this->set_signature('sig1=("@method" "@authority" "content-digest" "signature-agent")');
        $_SERVER['HTTP_CONTENT_DIGEST'] = 'sha-256=:abc=:';
        self::assertNull($this->resolve_and_get_sent($result));
        self::assertSame('unverified', $result['status']);
    }

    // ── Firma real ──────────────────────────────────────────────────────────

    /** Firma Ed25519 real (RFC 9421) de los componentes dados sobre la petición `$request`. */
    private function sign(array $components, array $request, string $agent_header = 'sig1="https://agent.example"'): void
    {
        $quoted = array_map(static fn(string $c): string => self::quote($c), $components);
        $params = '(' . implode(' ', $quoted) . ');created=' . time() . ';keyid="k1";alg="ed25519";tag="web-bot-auth"';
        $base   = self::base($components, $request + ['signature-agent' => $agent_header], $params);
        $_SERVER['HTTP_SIGNATURE_INPUT'] = 'sig1=' . $params;
        $_SERVER['HTTP_SIGNATURE']       = 'sig1=:' . base64_encode(sodium_crypto_sign_detached($base, $this->priv)) . ':';
        $_SERVER['HTTP_SIGNATURE_AGENT'] = $agent_header;
    }

    private static function quote(string $c): string
    {
        $parts = explode(';', $c, 2);
        return '"' . $parts[0] . '"' . (isset($parts[1]) ? ';' . $parts[1] : '');
    }

    /** Base de firma RFC 9421 con lo que da la petición (`method`, `url`, cabeceras en minúsculas). */
    private static function base(array $components, array $req, string $params): string
    {
        $lines = [];
        foreach ($components as $c) {
            $u = parse_url((string) $req['url']);
            if ('@method' === $c) {
                $v = strtoupper($req['method']);
            } elseif ('@authority' === $c) {
                $v = strtolower($u['host'] . (isset($u['port']) ? ':' . $u['port'] : ''));
            } elseif ('@target-uri' === $c) {
                $v = $req['url'];
            } elseif ('@path' === $c) {
                $v = $u['path'];
            } elseif ('@query' === $c) {
                $v = '?' . ($u['query'] ?? '');
            } elseif (str_starts_with($c, 'signature-agent;key=')) {
                preg_match('/sig1=("[^"]*")/', (string) $req['signature-agent'], $m);
                $v = $m[1];
            } else {
                $v = $req[$c];
            }
            $lines[] = self::quote($c) . ': ' . $v;
        }
        $lines[] = '"@signature-params": ' . $params;
        return implode("\n", $lines);
    }

    /** Lo que el servidor haría: reconstruir la base SOLO con lo recibido y comprobar la firma. */
    private function server_verifies(array $sent, array $components): bool
    {
        $h = $sent['headers'];
        if (!preg_match('/^sig1=(\(.*)$/', $h['signature-input'], $m)) {
            return false;
        }
        $req  = ['method' => $sent['method'], 'url' => $sent['url']] + $h;
        $base = self::base($components, $req, $m[1]);
        preg_match('/^sig1=:([^:]+):$/', $h['signature'], $s);
        return sodium_crypto_sign_verify_detached((string) base64_decode($s[1]), $base, $this->pub);
    }

    public function test_a_real_signature_over_authority_and_keyed_signature_agent_still_verifies(): void
    {
        $components = ['@authority', 'signature-agent;key="sig1"'];
        $this->sign($components, ['method' => 'POST', 'url' => self::ORIGIN . '/wp-json/wc/store/v1/checkout']);
        $sent = $this->resolve_and_get_sent($result);
        self::assertNotNull($sent, 'es la forma que documenta la biblioteca de Web Bot Auth');
        self::assertTrue($this->server_verifies($sent, $components));
        self::assertSame('verified', $result['status']);
        self::assertSame('wba:https://agent.example#k1', $result['agentId']);
    }

    public function test_a_real_signature_over_method_target_uri_with_a_harmless_query_still_verifies(): void
    {
        $_SERVER['REQUEST_URI'] = '/checkout/?_locale=es';
        $components = ['@method', '@target-uri', 'signature-agent'];
        $this->sign($components, ['method' => 'POST', 'url' => self::ORIGIN . '/checkout/?_locale=es'], '"https://agent.example"');
        $sent = $this->resolve_and_get_sent();
        self::assertNotNull($sent);
        self::assertTrue($this->server_verifies($sent, $components));
    }

    public function test_a_real_signature_over_method_path_authority_content_type_and_length_still_verifies(): void
    {
        $_SERVER['HTTP_CONTENT_TYPE']   = 'application/json';
        $_SERVER['HTTP_CONTENT_LENGTH'] = '42';
        $components = ['@method', '@path', '@authority', 'content-type', 'content-length', 'signature-agent;key="sig1"'];
        $this->sign($components, ['method' => 'POST', 'url' => self::ORIGIN . '/wp-json/wc/store/v1/checkout', 'content-type' => 'application/json', 'content-length' => '42']);
        $sent = $this->resolve_and_get_sent();
        self::assertNotNull($sent);
        self::assertTrue($this->server_verifies($sent, $components));
    }

    // ── Lectura limpia de $_SERVER ──────────────────────────────────────────

    public function test_read_request_returns_only_the_listed_variables(): void
    {
        $_SERVER['HTTP_SIGNATURE_INPUT'] = 'sig1=("@authority")';
        $_SERVER['HTTP_COOKIE']          = 'wordpress_logged_in=secret';
        $_SERVER['HTTP_X_WP_NONCE']      = 'nonce';
        $_SERVER['HTTP_AUTHORIZATION']   = 'Bearer secret';
        $_SERVER['HTTP_CONTENT_DIGEST']  = 'sha-256=:abc=:';
        $_SERVER['REQUEST_URI']          = '/a%2Fb?x=%20y';
        $out = Trusteed_Browser_Agent_Signature::read_request();
        self::assertSame('sig1=("@authority")', $out['HTTP_SIGNATURE_INPUT']);
        self::assertSame('/a%2Fb?x=%20y', $out['REQUEST_URI'], 'los %xx se conservan');
        foreach (['HTTP_COOKIE', 'HTTP_X_WP_NONCE', 'HTTP_AUTHORIZATION', 'HTTP_CONTENT_DIGEST'] as $k) {
            self::assertArrayNotHasKey($k, $out);
        }
        self::assertArrayNotHasKey('ALTERED', $out);
        unset($_SERVER['HTTP_AUTHORIZATION']);
    }

    public function test_a_value_the_cleaning_would_alter_is_not_sent_and_the_request_stays_unverified(): void
    {
        foreach (["sig1=(\"@authority\")<script>alert(1)</script>", "sig1=(\"@authority\")\x01", "sig1=(\"@authority\")\xc3\xa9", str_repeat('a', 4097)] as $bad) {
            $GLOBALS['__amcp_wp_remote_post_calls'] = 0;
            $this->set_signature('sig1=("@method" "@authority" "signature-agent")');
            $_SERVER['HTTP_CONTENT_TYPE'] = $bad;
            $out = Trusteed_Browser_Agent_Signature::read_request();
            self::assertSame('1', $out['ALTERED'] ?? null);
            self::assertArrayNotHasKey('HTTP_CONTENT_TYPE', $out);
            self::assertNull($this->resolve_and_get_sent($result));
            self::assertSame('unverified', $result['status']);
        }
        unset($_SERVER['HTTP_CONTENT_TYPE']);
    }

    public function test_a_signature_agent_with_percent_20_is_kept_byte_for_byte_and_still_verifies(): void
    {
        $agent = '"https://agent.example/a%20b"';
        $_SERVER['HTTP_SIGNATURE_AGENT'] = $agent;
        self::assertSame($agent, Trusteed_Browser_Agent_Signature::read_request()['HTTP_SIGNATURE_AGENT']);
        $components = ['@authority', 'signature-agent'];
        $this->sign($components, ['method' => 'POST', 'url' => self::ORIGIN . '/'], $agent);
        $sent = $this->resolve_and_get_sent();
        self::assertSame($agent, $sent['headers']['signature-agent']);
        self::assertTrue($this->server_verifies($sent, $components));
    }

    public function test_read_request_skips_non_string_values(): void
    {
        $_SERVER['HTTP_SIGNATURE'] = ['x'];
        self::assertArrayNotHasKey('HTTP_SIGNATURE', Trusteed_Browser_Agent_Signature::read_request());
    }
}
