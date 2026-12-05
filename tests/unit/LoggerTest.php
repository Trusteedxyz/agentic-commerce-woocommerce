<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

/**
 * Trusteed_Logger: single WooCommerce-logger entry point, scrubbed.
 */
final class LoggerTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Stub_WC_Logger::$records = [];
        Stub_WC_Logger::$mode = 'ok';
        // El stub reenvía a error_log(); en este test no queremos ruido.
        $this->prev = (string) ini_get('error_log');
        ini_set('error_log', '/dev/null');
    }

    protected function tearDown(): void
    {
        ini_set('error_log', $this->prev);
        Stub_WC_Logger::$mode = 'ok';
        parent::tearDown();
    }

    private string $prev = '';

    public function test_levels_and_source(): void
    {
        Trusteed_Logger::error('e');
        Trusteed_Logger::warning('w');
        Trusteed_Logger::info('i');
        $levels = array_column(Stub_WC_Logger::$records, 'level');
        self::assertSame(['error', 'warning', 'info'], $levels);
        foreach (Stub_WC_Logger::$records as $r) {
            self::assertSame('trusteed', $r['context']['source']);
        }
    }

    public function test_debug_only_with_wp_debug(): void
    {
        // WP_DEBUG no está definida (o es false) en la suite: nada se escribe.
        if (defined('WP_DEBUG') && WP_DEBUG) {
            self::markTestSkipped('WP_DEBUG ya está activa en este proceso.');
        }
        Trusteed_Logger::debug('nope');
        self::assertSame([], Stub_WC_Logger::$records);
    }

    public function test_debug_is_written_when_wp_debug_is_true(): void
    {
        $code = 'define("ABSPATH","/x/"); define("WP_DEBUG", true);'
            . 'class L { public function log($l,$m,$c=[]){ echo $l."|".$m; } }'
            . 'function wc_get_logger(){ return new L(); }'
            . 'require "' . __DIR__ . '/../../includes/class-logger.php"; Trusteed_Logger::debug("hola");';
        self::assertSame('debug|hola', $this->runPhp($code));
    }

    public function test_woocommerce_absent_is_silent_and_never_throws(): void
    {
        $code = 'define("ABSPATH","/x/"); require "' . __DIR__ . '/../../includes/class-logger.php";'
            . 'Trusteed_Logger::error("x"); Trusteed_Logger::debug("y"); echo "ok";';
        self::assertSame('ok', $this->runPhp($code));
    }

    public function test_a_broken_logger_never_breaks_the_request(): void
    {
        Stub_WC_Logger::$mode = 'throw';
        Trusteed_Logger::error('x');
        Stub_WC_Logger::$mode = 'null';
        Trusteed_Logger::error('x');
        self::assertSame([], Stub_WC_Logger::$records);
    }

    public function test_message_is_scrubbed(): void
    {
        $jws = 'eyJhbGciOiJFZERTQSJ9.eyJzdWIiOiJ4In0.c2lnbmF0dXJlc2lnbmF0dXJl';
        $raw = 'failed for jane.doe@example.com Authorization: Bearer abc.def-123 token=SECRETVALUE '
            . 'jws ' . $jws . ' key ' . str_repeat('A1b2', 12)
            . ' url https://user:pw@api.example.com/p?api_key=zzz&x=1 password: hunter2';
        Trusteed_Logger::error($raw);
        $m = Stub_WC_Logger::$records[0]['message'];
        foreach (['jane.doe@example.com', 'abc.def-123', 'SECRETVALUE', $jws, str_repeat('A1b2', 12), 'user:pw', 'api_key=zzz', 'hunter2'] as $leak) {
            self::assertStringNotContainsString($leak, $m, $leak);
        }
        self::assertStringContainsString('api.example.com/p', $m, 'el host y la ruta sí se conservan');
    }

    public function test_message_is_truncated(): void
    {
        Trusteed_Logger::error(str_repeat('word ', 400));
        self::assertLessThanOrEqual(Trusteed_Logger::MAX_LENGTH + 3, strlen(Stub_WC_Logger::$records[0]['message']));
    }

    public function test_plain_diagnostics_survive(): void
    {
        Trusteed_Logger::warning('[amcp.enforcement_indeterminate] platform=woocommerce merchant=11111111-2222-3333-4444-555555555555 mode=enforce reason=http_5xx decision=BLOCK');
        self::assertStringContainsString('merchant=11111111-2222-3333-4444-555555555555', Stub_WC_Logger::$records[0]['message']);
        self::assertStringContainsString('reason=http_5xx', Stub_WC_Logger::$records[0]['message']);
    }

    public function test_context_redacts_sensitive_keys_and_drops_non_scalars(): void
    {
        Trusteed_Logger::error('m', [
            'api_key' => 'sk_live_123',
            'Authorization' => 'Bearer x',
            'email' => 'a@b.co',
            'order' => 42,
            'nested' => ['a' => 1],
            'source' => 'spoofed',
        ]);
        $c = Stub_WC_Logger::$records[0]['context'];
        self::assertSame('[redacted]', $c['api_key']);
        self::assertSame('[redacted]', $c['Authorization']);
        self::assertSame('[redacted]', $c['email']);
        self::assertSame('42', $c['order']);
        self::assertArrayNotHasKey('nested', $c);
        self::assertSame('trusteed', $c['source'], 'el source no se puede suplantar');
    }

    public function test_x_headers_and_dashed_keys_are_masked(): void
    {
        $dashed = 'sk-live-abcdefghijklmnopqrstuvwxyz-0123456789';
        Trusteed_Logger::error('call failed X-AgenticMCP-Key: amcp_k3y_secretvalue99 and X-Foo-Token=abc123 key ' . $dashed . ' x-api-secret: zzz');
        $m = Stub_WC_Logger::$records[0]['message'];
        foreach (['amcp_k3y_secretvalue99', 'abc123', $dashed, 'zzz', 'abcdefghijklmnop'] as $leak) {
            self::assertStringNotContainsString($leak, $m, $leak);
        }
    }

    public function test_when_a_regex_fails_a_fixed_marker_is_written(): void
    {
        $jit = ini_get('pcre.jit');
        $lim = ini_get('pcre.backtrack_limit');
        ini_set('pcre.jit', '0');
        ini_set('pcre.backtrack_limit', '5');
        try {
            Trusteed_Logger::error('SECRET ' . str_repeat('A', 100000));
        } finally {
            ini_set('pcre.jit', (string) $jit);
            ini_set('pcre.backtrack_limit', (string) $lim);
        }
        self::assertSame('[redacted: message not loggable]', Stub_WC_Logger::$records[0]['message']);
    }

    public function test_input_is_cut_before_scrubbing(): void
    {
        Trusteed_Logger::error(str_repeat('x ', 50000) . 'token=LATE');
        self::assertLessThanOrEqual(Trusteed_Logger::MAX_LENGTH + 3, strlen(Stub_WC_Logger::$records[0]['message']));
        self::assertStringNotContainsString('LATE', Stub_WC_Logger::$records[0]['message']);
    }

    private function runPhp(string $code): string
    {
        $out = [];
        exec(escapeshellarg(PHP_BINARY) . ' -r ' . escapeshellarg($code) . ' 2>&1', $out);
        return implode("\n", $out);
    }
}
