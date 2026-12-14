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
                public array $statuses = [];
                public $during = null;
                public function post(string $endpoint, array $body) {
                    $this->batches[] = array_column($body['products'], 'external_id');
                    if ($this->during) { ($this->during)(); }
                    return ['status' => array_shift($this->statuses) ?? 200, 'body' => []];
                }
            }
            class Chain_Product {
                public function __construct(private int $id, private string $price, private string $name, private string $stock) {}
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
            $p = ($override[$i] ?? []) + ['price' => '9.99', 'name' => "P$i", 'stock' => 'instock'];
            $GLOBALS['__chain_products'][] = new Chain_Product($i, $p['price'], $p['name'], $p['stock']);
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
