<?php

declare(strict_types=1);

/**
 * 2.5.19: el latido encola el sync completo sólo cuando toca, y el dominio de la
 * tienda sirve sólo los tres documentos por tienda, sin filtrar errores.
 */

if (!defined('TRUSTEED_API_BASE')) {
    define('TRUSTEED_API_BASE', 'https://api.trusteed.xyz');
}
if (!function_exists('wp_next_scheduled')) {
    function wp_next_scheduled($hook, $args = []) { return $GLOBALS['__trusteed_next'][$hook] ?? false; }
}
if (!function_exists('wp_remote_retrieve_header')) {
    function wp_remote_retrieve_header($response, $header) { return $response['headers'][$header] ?? ''; }
}

if (!function_exists('wp_parse_url')) {
    function wp_parse_url($url, $component = -1) { return parse_url($url, $component); }
}
if (!function_exists('esc_url_raw')) {
    function esc_url_raw($url) { return $url; }
}
if (!function_exists('untrailingslashit')) {
    function untrailingslashit($s) { return rtrim($s, '/'); }
}
if (!function_exists('absint')) {
    function absint($n) { return abs((int) $n); }
}
if (!function_exists('wp_remote_request')) {
    function wp_remote_request($url, $args = []) { return $GLOBALS['__trusteed_heartbeat_response']; }
}
if (!function_exists('wp_remote_retrieve_headers')) {
    function wp_remote_retrieve_headers($response) { return []; }
}

require_once __DIR__ . '/../../includes/class-trusteed-options.php';
require_once __DIR__ . '/../../includes/class-crypto-helper.php';
require_once __DIR__ . '/../../includes/class-heartbeat.php';
require_once __DIR__ . '/../../includes/class-well-known-mirror.php';

use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;
use PHPUnit\Framework\TestCase;

#[RunTestsInSeparateProcesses]
final class HeartbeatFullSyncAndWellKnownTest extends TestCase
{
    protected function setUp(): void
    {
        // En proceso aparte: otros tests declaran un Trusteed_Api_Client de mentira.
        require_once __DIR__ . '/../../includes/class-api-client.php';
        ini_set('error_log', '/dev/null'); // El logger escribe a stderr y el proceso aparte lo da por error.
        $GLOBALS['__amcp_options_store'] = ['agenticmcp_api_key' => 'amcp_wc_test', 'agenticmcp_store_slug' => 'xures'];
        $GLOBALS['__amcp_transients_store'] = [];
        $GLOBALS['__amcp_transient_expiry'] = [];
        $GLOBALS['__amcp_transient_ttls'] = [];
        $GLOBALS['__amcp_wp_schedule_single_event_calls'] = [];
        $GLOBALS['__amcp_remote_get_calls'] = [];
        $GLOBALS['__amcp_remote_get_responses'] = [];
        $GLOBALS['__trusteed_next'] = [];
    }

    private function queued(): int
    {
        Trusteed_Heartbeat::maybe_enqueue_full_sync();
        return count($GLOBALS['__amcp_wp_schedule_single_event_calls']);
    }

    public function test_enqueues_when_never_synced(): void
    {
        $this->assertSame(1, $this->queued());
    }

    public function test_enqueues_when_the_last_success_is_old(): void
    {
        $GLOBALS['__amcp_options_store']['agenticmcp_last_sync_success'] = gmdate('c', time() - 5 * 3600);
        $this->assertSame(1, $this->queued());
    }

    public function test_does_not_enqueue_when_recent_and_never_marks_it_synced(): void
    {
        $stamp = gmdate('c', time() - 3600);
        $GLOBALS['__amcp_options_store']['agenticmcp_last_sync_success'] = $stamp;
        $this->assertSame(0, $this->queued());
        $this->assertSame($stamp, $GLOBALS['__amcp_options_store']['agenticmcp_last_sync_success']);
    }

    public function test_a_sync_that_never_succeeds_is_not_requeued_on_every_heartbeat(): void
    {
        $this->assertSame(1, $this->queued());
        $GLOBALS['__trusteed_next'] = []; // La acción ya corrió (y falló).
        $this->assertSame(1, $this->queued());
    }

    public function test_does_not_enqueue_twice(): void
    {
        $GLOBALS['__trusteed_next'][Trusteed_Heartbeat::FULL_SYNC_HOOK] = time() + 5;
        $this->assertSame(0, $this->queued());
    }

    /** @dataProvider heartbeats */
    public function test_only_a_2xx_heartbeat_enqueues(int $code, int $expected): void
    {
        $GLOBALS['__trusteed_heartbeat_response'] = ['response' => ['code' => $code], 'body' => '{}'];
        $this->assertSame(1 === $expected, Trusteed_Heartbeat::send());
        $this->assertCount($expected, $GLOBALS['__amcp_wp_schedule_single_event_calls']);
    }

    public static function heartbeats(): array
    {
        return ['200' => [200, 1], '401 sin mensaje' => [401, 0], '500' => [500, 0]];
    }

    public function test_serves_only_the_three_per_store_documents_from_the_configured_api(): void
    {
        $this->assertSame('https://api.trusteed.xyz/.well-known/ucp?store=xures', Trusteed_Well_Known_Mirror::source_url('/.well-known/ucp'));
        $this->assertSame('https://api.trusteed.xyz/.well-known/ucp-capabilities.json?store=xures', Trusteed_Well_Known_Mirror::source_url('/.well-known/ucp-capabilities.json'));
        $this->assertSame('https://api.trusteed.xyz/xures/.well-known/agent-card.json', Trusteed_Well_Known_Mirror::source_url('/.well-known/agent-card.json'));
        foreach (['/.well-known/mcp.json', '/.well-known/acp.json', '/.well-known/ucp/', '/.well-known/amcp-verify.txt', '/.well-known/../x'] as $path) {
            $this->assertNull(Trusteed_Well_Known_Mirror::document($path), $path);
        }
        $this->assertSame([], $GLOBALS['__amcp_remote_get_calls']);
    }

    public function test_serves_nothing_when_disconnected_or_the_slug_is_not_a_slug(): void
    {
        $GLOBALS['__amcp_options_store']['agenticmcp_store_slug'] = 'x/../../admin';
        $this->assertNull(Trusteed_Well_Known_Mirror::document('/.well-known/ucp'));
        $GLOBALS['__amcp_options_store'] = ['agenticmcp_store_slug' => 'xures'];
        $this->assertNull(Trusteed_Well_Known_Mirror::document('/.well-known/ucp'));
    }

    public function test_copies_the_body_and_signature_and_caches_it(): void
    {
        $url = 'https://api.trusteed.xyz/.well-known/ucp?store=xures';
        $GLOBALS['__amcp_remote_get_responses'][$url] = ['response' => ['code' => 200], 'body' => '{"a": 1}', 'headers' => ['x-jws-signature' => 'sig', 'set-cookie' => 'no']];
        $first = Trusteed_Well_Known_Mirror::document('/.well-known/ucp');
        $this->assertSame(['status' => 200, 'body' => '{"a": 1}', 'headers' => ['X-JWS-Signature' => 'sig']], $first);
        $this->assertSame($first, Trusteed_Well_Known_Mirror::document('/.well-known/ucp'));
        $this->assertCount(1, $GLOBALS['__amcp_remote_get_calls']);
        $this->assertSame(0, $GLOBALS['__amcp_remote_get_calls'][0]['args']['redirection']);
        $this->assertSame([300], array_values($GLOBALS['__amcp_transient_ttls']));
    }

    /** @dataProvider failures */
    public function test_failures_answer_404_or_503_without_details_and_expire_soon($response, int $status): void
    {
        $url = 'https://api.trusteed.xyz/xures/.well-known/agent-card.json';
        if (null !== $response) {
            $GLOBALS['__amcp_remote_get_responses'][$url] = $response;
        }
        $doc = Trusteed_Well_Known_Mirror::document('/.well-known/agent-card.json');
        $this->assertSame($status, $doc['status']);
        $this->assertStringNotContainsString('secret', $doc['body']);
        $this->assertSame([60], array_values($GLOBALS['__amcp_transient_ttls']));
    }

    public static function failures(): array
    {
        return [
            'upstream 404' => [['response' => ['code' => 404], 'body' => 'secret'], 404],
            'upstream 500' => [['response' => ['code' => 500], 'body' => 'secret'], 503],
            'redirect' => [['response' => ['code' => 302], 'body' => 'secret'], 503],
            '200 html' => [['response' => ['code' => 200], 'body' => '<html>secret</html>'], 503],
            'transport error' => [null, 503],
        ];
    }
}
