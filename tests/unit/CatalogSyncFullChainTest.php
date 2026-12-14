<?php

declare(strict_types=1);

/**
 * 2.5.19: un producto que la API rechazaría se omite en vez de tumbar su lote, y
 * el sync completo en segundo plano es una acción por página, reanudable.
 */

use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;
use PHPUnit\Framework\TestCase;

#[RunTestsInSeparateProcesses]
final class CatalogSyncFullChainTest extends TestCase
{
    private const STATE = 'agenticmcp_full_sync_state';

    protected function setUp(): void
    {
        ini_set('error_log', '/dev/null'); // El logger escribe a stderr y el proceso aparte lo da por error.
        eval(<<<'PHP'
            class Trusteed_Api_Client {
                public array $batches = [];
                public array $bytes = [];
                public array $statuses = [];
                public $during = null;
                public function post(string $endpoint, array $body) {
                    $this->batches[] = array_column($body['products'], 'external_id');
                    $this->bytes[] = strlen(json_encode($body));
                    if ($this->during) { ($this->during)(); }
                    return ['status' => array_shift($this->statuses) ?? 200, 'body' => []];
                }
            }
            class Chain_Product {
                public function __construct(private int $id, private string $price, private string $name, private string $stock, private string $desc) {}
                public function get_description() { return $this->desc; }
                public function get_id() { return $this->id; }
                public function get_name() { return $this->name; }
                public function get_price() { return $this->price; }
                public function get_stock_status() { return $this->stock; }
                public function get_permalink() { return 'https://x.test/p/' . $this->id; }
                public function get_type() { return 'simple'; }
                public function get_category_ids() { return []; }
                public function get_gallery_image_ids() { return []; }
                public function get_image_id() { return 0; }
                public function __call($n, $a) { return 'get_stock_quantity' === $n ? null : ''; }
            }
            function wc_get_products($args) {
                return array_slice($GLOBALS['__chain_products'], ($args['page'] - 1) * $args['limit'], $args['limit']);
            }
            function wp_strip_all_tags($s) { return $s; }
            function get_the_terms($id, $tax) { return false; }
            function wp_send_json_success($d) { $GLOBALS['__chain_json'] = [true, $d]; }
            function wp_send_json_error($d) { $GLOBALS['__chain_json'] = [false, $d]; }
            function current_user_can($c) { return true; }
PHP);
        require_once __DIR__ . '/../../includes/class-heartbeat.php';
        require_once __DIR__ . '/../../includes/class-catalog-sync.php';
        $GLOBALS['__amcp_options_store'] = [];
        $GLOBALS['__amcp_transients_store'] = [];
        $GLOBALS['__amcp_wp_schedule_single_event_calls'] = [];
        $this->products(3);
    }

    private function products(int $n, array $override = []): void
    {
        $GLOBALS['__chain_products'] = [];
        for ($i = 1; $i <= $n; $i++) {
            $p = ($override[$i] ?? []) + ['price' => '9.99', 'name' => "P$i", 'stock' => 'instock', 'desc' => ''];
            $GLOBALS['__chain_products'][] = new Chain_Product($i, $p['price'], $p['name'], $p['stock'], $p['desc']);
        }
    }

    private function sync(Trusteed_Api_Client $api, bool $connected = true): Trusteed_Catalog_Sync
    {
        return new class($api, $connected) extends Trusteed_Catalog_Sync {
            public function __construct($client, private bool $connected) { parent::__construct($client); }
            protected function is_connected() { return $this->connected; }
        };
    }

    private function scheduled(): int
    {
        return count($GLOBALS['__amcp_wp_schedule_single_event_calls']);
    }

    private function succeeded(): bool
    {
        return false !== get_option('agenticmcp_last_sync_success');
    }

    public function test_an_unsendable_product_is_skipped_counted_and_does_not_block_success(): void
    {
        $api = new Trusteed_Api_Client();
        $this->products(5, [2 => ['price' => ''], 3 => ['name' => ''], 4 => ['stock' => 'preorder']]);

        $result = $this->sync($api)->sync_full_catalog();

        $this->assertSame([['1', '5']], $api->batches);
        $this->assertSame([2, 3, 0], [$result['total_synced'], $result['total_skipped'], $result['total_errors']]);
        $this->assertTrue($this->succeeded());
    }

    public function test_a_bad_element_is_dropped_and_the_product_is_still_sent(): void
    {
        $long = str_repeat('s', 192);
        $good = ['src' => 'https://x.test/a b.jpg', 'alt' => ''];
        $variation = ['external_id' => '8', 'title' => 'M', 'price' => '1', 'stock_status' => 'instock'];
        $clean = $this->sanitize([
            'sku'            => $long,
            'price'          => 12.5,
            'currency'       => 'USDT',
            'stock_quantity' => 1.5,
            'categories'     => [['id' => '1', 'name' => ''], ['id' => '2', 'name' => 'Ok']],
            'images'         => [['src' => '', 'alt' => ''], ['src' => '//cdn.x.test/b.jpg', 'alt' => ''], $good],
            'variations'     => [['title' => ''] + $variation, ['stock_status' => ''] + $variation, $variation],
        ]);

        $this->assertArrayNotHasKey('sku', $clean);
        $this->assertArrayNotHasKey('currency', $clean);
        $this->assertArrayNotHasKey('stock_quantity', $clean);
        $this->assertSame('12.5', $clean['price']);
        $this->assertSame([['id' => '2', 'name' => 'Ok']], $clean['categories']);
        $this->assertSame([$good], $clean['images']);
        $this->assertSame([$variation], $clean['variations']);
    }

    public function test_what_the_api_accepts_is_left_as_it_is(): void
    {
        $payload = [
            'sku'            => str_repeat('s', 191),
            'currency'       => 'EUR',
            'stock_quantity' => 4,
            'images'         => [['src' => 'http://localhost:8087/ñ.jpg', 'alt' => '']],
            'permalink'      => 'http://[::1]:8087/?p=1',
        ];

        $this->assertSame($payload, array_intersect_key($this->sanitize($payload), $payload));
        $this->assertSame(5, $this->sanitize(['stock_quantity' => 5.0])['stock_quantity']);
    }

    #[\PHPUnit\Framework\Attributes\TestWith([''])]
    #[\PHPUnit\Framework\Attributes\TestWith(['/producto/x'])]
    #[\PHPUnit\Framework\Attributes\TestWith(['https://'])]
    #[\PHPUnit\Framework\Attributes\TestWith(['https://mi tienda.test/p'])]
    #[\PHPUnit\Framework\Attributes\TestWith(['https://x.test:99999/p'])]
    public function test_a_product_without_a_valid_permalink_is_left_out(string $permalink): void
    {
        $this->assertNull($this->sanitize(['permalink' => $permalink]));
    }

    private function sanitize(array $override): ?array
    {
        $payload = $override + [
            'external_id'  => '1',
            'name'         => 'P',
            'price'        => '1',
            'stock_status' => 'instock',
            'permalink'    => 'https://x.test/p',
            'categories'   => [],
            'images'       => [],
        ];
        $method = new ReflectionMethod(Trusteed_Catalog_Sync::class, 'sanitize_payload');
        $method->setAccessible(true);
        return $method->invoke($this->sync(new Trusteed_Api_Client()), $payload);
    }

    public function test_a_position_without_a_timestamp_starts_again(): void
    {
        $api = new Trusteed_Api_Client();
        update_option(self::STATE, ['page' => 3]);

        $this->sync($api)->sync_full_catalog_step();

        $this->assertSame('1', $api->batches[0][0]);
    }

    public function test_disconnecting_forgets_the_pause(): void
    {
        $src = (string) file_get_contents(__DIR__ . '/../../includes/class-settings.php');
        $this->assertStringContainsString("delete_transient( 'agenticmcp_full_sync_pause' );", $src);
    }

    public function test_a_page_with_nothing_sendable_sends_no_empty_batch(): void
    {
        $api = new Trusteed_Api_Client();
        $this->products(1, [1 => ['price' => '']]);

        $this->sync($api)->sync_full_catalog_step();

        $this->assertSame([], $api->batches);
        $this->assertTrue($this->succeeded());
    }

    public function test_each_run_sends_one_page_and_only_the_last_marks_success(): void
    {
        $api = new Trusteed_Api_Client();
        $this->products(250);
        $sync = $this->sync($api);

        $sync->sync_full_catalog_step();
        $this->assertSame([1, 1, false], [count($api->batches), $this->scheduled(), $this->succeeded()]);
        $this->assertSame(Trusteed_Heartbeat::FULL_SYNC_HOOK, $GLOBALS['__amcp_wp_schedule_single_event_calls'][0]['hook']);

        $sync->sync_full_catalog_step();
        $sync->sync_full_catalog_step();

        $this->assertSame([100, 100, 50], array_map('count', $api->batches));
        $this->assertSame('101', $api->batches[1][0]);
        $this->assertSame([2, true], [$this->scheduled(), $this->succeeded()]);
        $this->assertFalse(get_option(self::STATE));
    }

    private function heavy(int $n, int $bytes = 20000): void
    {
        $this->products($n, array_fill(1, $n, ['desc' => str_repeat('d', $bytes)]));
    }

    public function test_a_heavy_page_is_split_under_the_body_limit_without_skipping_or_repeating(): void
    {
        $api = new Trusteed_Api_Client();
        $this->heavy(150);
        $sync = $this->sync($api);

        $sync->sync_full_catalog_step();
        $this->assertGreaterThan(1, count($api->batches));
        $this->assertSame(1, $this->scheduled());

        $sync->sync_full_catalog_step();

        $this->assertSame(array_map('strval', range(1, 150)), array_merge(...$api->batches));
        $this->assertLessThanOrEqual(900 * 1024, max($api->bytes));
        $this->assertTrue($this->succeeded());
    }

    public function test_a_failed_part_of_a_page_stops_it_and_the_whole_page_is_retried(): void
    {
        $api = new Trusteed_Api_Client();
        $api->statuses = [200, 500];
        $this->heavy(100);
        $sync = $this->sync($api);

        $sync->sync_full_catalog_step();
        $this->assertSame([2, 0, false], [count($api->batches), $this->scheduled(), $this->succeeded()]);

        $sync->sync_full_catalog_step();
        $this->assertSame('1', $api->batches[2][0]);
        $this->assertSame(1, $this->scheduled()); // La página entró: ahora sí avanza.
    }

    public function test_the_button_splits_too_and_counts_every_part(): void
    {
        $api = new Trusteed_Api_Client();
        $this->heavy(100);

        $result = $this->sync($api)->sync_full_catalog();

        $this->assertGreaterThan(1, count($api->batches));
        $this->assertSame([100, 0], [$result['total_synced'], $result['total_errors']]);
    }

    public function test_a_product_that_alone_exceeds_the_limit_is_skipped_and_counted(): void
    {
        $api = new Trusteed_Api_Client();
        $this->products(3, [2 => ['desc' => str_repeat('d', 950000)]]);

        $result = $this->sync($api)->sync_full_catalog();

        $this->assertSame([['1', '3']], $api->batches);
        $this->assertSame([2, 1], [$result['total_synced'], $result['total_skipped']]);
    }

    public function test_it_stops_at_the_first_failed_batch_and_resumes_there(): void
    {
        $api = new Trusteed_Api_Client();
        $api->statuses = [200, 500];
        $this->products(250);
        $sync = $this->sync($api);

        $sync->sync_full_catalog_step();
        $sync->sync_full_catalog_step();
        $this->assertSame([1, false], [$this->scheduled(), $this->succeeded()]);

        $sync->sync_full_catalog_step();
        $this->assertSame('101', $api->batches[2][0]);
    }

    public function test_a_stale_position_starts_again_from_the_first_page(): void
    {
        $api = new Trusteed_Api_Client();
        $this->products(250);
        update_option(self::STATE, ['page' => 3, 'run' => 'old', 'started' => time() - 2 * 86400]);

        $this->sync($api)->sync_full_catalog_step();

        $this->assertSame('1', $api->batches[0][0]);
    }

    public function test_a_disconnected_store_sends_nothing_and_forgets_the_position(): void
    {
        $api = new Trusteed_Api_Client();
        update_option(self::STATE, ['page' => 2, 'run' => 'a', 'started' => time()]);

        $this->sync($api, false)->sync_full_catalog_step();

        $this->assertSame([[], 0, false], [$api->batches, $this->scheduled(), get_option(self::STATE)]);
    }

    public function test_the_chain_is_abandoned_when_its_state_is_removed_while_it_sends(): void
    {
        $api = new Trusteed_Api_Client();
        $api->during = static function () { delete_option('agenticmcp_full_sync_state'); };
        $this->products(250);

        $this->sync($api)->sync_full_catalog_step();

        $this->assertSame([0, false], [$this->scheduled(), get_option(self::STATE)]);
    }

    public function test_the_manual_button_supersedes_the_chain_and_holds_the_heartbeat_back(): void
    {
        update_option(self::STATE, ['page' => 2, 'run' => 'a', 'started' => time()]);

        $this->sync(new Trusteed_Api_Client())->sync_full_catalog();

        $this->assertFalse(get_option(self::STATE));
        $this->assertNotFalse(get_transient('agenticmcp_full_sync_pause'));
    }

    public function test_the_next_page_goes_to_action_scheduler_without_arguments(): void
    {
        eval('function as_enqueue_async_action($hook, $args = [], $group = "") { $GLOBALS["__chain_as"][] = [$hook, $args, $group]; }');
        $this->products(150);

        $this->sync(new Trusteed_Api_Client())->sync_full_catalog_step();

        $this->assertSame([['trusteed_full_catalog_sync', [], 'trusteed']], $GLOBALS['__chain_as']);
    }
}
