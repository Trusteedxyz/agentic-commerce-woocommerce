<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-agent-woo-adapter.php';

if (!function_exists('wc_get_order_statuses')) {
    function wc_get_order_statuses(): array
    {
        return ['wc-pending' => 'Pending', 'wc-processing' => 'Processing'];
    }
}

/**
 * La búsqueda por id de Trusteed no depende de cómo guarde WooCommerce los pedidos: lo que devuelve
 * el almacén se verifica contra el id buscado.
 */
final class AgentWooAdapterFindOrderTest extends TestCase
{
    private static function order(int $id, string $trusteed, string $via = 'trusteed_agent'): object
    {
        return new class($id, $trusteed, $via) {
            public function __construct(private int $id, private string $trusteed, private string $via) {}
            public function get_created_via(): string { return $this->via; }
            public function get_id(): int { return $this->id; }
            public function get_order_number(): string { return (string) $this->id; }
            public function get_status(): string { return 'processing'; }
            public function get_total(): string { return '25.00'; }
            public function get_currency(): string { return 'EUR'; }
            public function get_meta(string $k, bool $single = true) { return '_trusteed_order_id' === $k ? $this->trusteed : ''; }
            public function is_paid(): bool { return true; }
            public function get_transaction_id(): string { return ''; }
            public function get_checkout_payment_url(): string { return 'https://example.test/pay?key=SECRET'; }
        };
    }

    public function test_an_order_with_the_searched_id_is_returned(): void
    {
        $adapter = new Trusteed_Agent_Woo_Adapter(null);
        $found   = $adapter->find_order_by_trusteed_id('t-1', fn(array $q): array => [self::order(10, 't-1')]);
        self::assertSame(10, $found['id'] ?? null);
    }

    public function test_a_store_that_ignores_the_filters_never_returns_another_persons_order(): void
    {
        $adapter = new Trusteed_Agent_Woo_Adapter(null);
        $found   = $adapter->find_order_by_trusteed_id('t-1', fn(array $q): array => [self::order(99, 'otra-persona')]);
        self::assertNull($found);
        self::assertNull($adapter->find_order_by_trusteed_id('t-1', fn(array $q): array => [self::order(99, '')]), 'pedido sin id de Trusteed');
        self::assertNull($adapter->find_order_by_trusteed_id('t-1', fn(array $q): array => []));
    }

    public function test_the_query_carries_the_filter_in_both_forms(): void
    {
        $seen = [];
        (new Trusteed_Agent_Woo_Adapter(null))->find_order_by_trusteed_id('t-1', function (array $q) use (&$seen): array { $seen = $q; return []; });
        self::assertSame('t-1', $seen['meta_value'] ?? null);
        self::assertSame('t-1', $seen['meta_query'][0]['value'] ?? null);
    }

    public function test_only_an_order_created_by_trusteed_counts(): void
    {
        $adapter = new Trusteed_Agent_Woo_Adapter(null);
        self::assertNull($adapter->find_order_by_trusteed_id('t-1', fn(array $q): array => [self::order(10, 't-1', 'checkout')]));
    }

    public function test_with_duplicates_the_oldest_wins_and_the_query_asks_for_oldest_first(): void
    {
        $seen    = [];
        $adapter = new Trusteed_Agent_Woo_Adapter(null);
        $found   = $adapter->find_order_by_trusteed_id('t-1', function (array $q) use (&$seen): array {
            $seen = $q;
            return [self::order(30, 't-1'), self::order(12, 't-1'), self::order(20, 't-1')];
        });
        self::assertSame(12, $found['id']);
        self::assertSame('ASC', $seen['order']);
    }

    public function test_the_reference_must_match_exactly(): void
    {
        $adapter = new Trusteed_Agent_Woo_Adapter(null);
        self::assertNull($adapter->find_order_by_trusteed_id('t-1', fn(array $q): array => [self::order(10, 't-1 ')]));
        self::assertNull($adapter->find_order_by_trusteed_id('t-1', fn(array $q): array => [self::order(10, 'T-1')]));
    }
}
