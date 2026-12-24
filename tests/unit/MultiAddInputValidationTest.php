<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-cart-bridge.php';
require_once __DIR__ . '/../../includes/class-multi-add-handler.php';

/**
 * Enlace público multi-add: validación estricta de `items`, sin fatales.
 */
final class MultiAddInputValidationTest extends TestCase
{
    public function test_valid_items_are_kept(): void
    {
        $items = Trusteed_Multi_Add_Handler::parse_items([
            ['product_id' => '12', 'quantity' => '3'],
            ['product_id' => '20', 'quantity' => '1', 'variation_id' => '21'],
        ]);
        self::assertSame([
            ['product_id' => 12, 'quantity' => 3, 'variation_id' => 0],
            ['product_id' => 20, 'quantity' => 1, 'variation_id' => 21],
        ], $items);
    }

    /** @dataProvider invalid */
    public function test_invalid_items_are_dropped_without_fatal($item): void
    {
        self::assertSame([], Trusteed_Multi_Add_Handler::parse_items([$item]));
    }

    public static function invalid(): array
    {
        return [
            'not an array'     => ['12:3'],
            'zero quantity'    => [['product_id' => '5', 'quantity' => '0']],
            'zero product'     => [['product_id' => '0', 'quantity' => '1']],
            'negative'         => [['product_id' => '-5', 'quantity' => '1']],
            'float'            => [['product_id' => '5.5', 'quantity' => '1']],
            'letters'          => [['product_id' => '5abc', 'quantity' => '1']],
            'sql-ish'          => [['product_id' => "5' OR 1=1", 'quantity' => '1']],
            'huge quantity'    => [['product_id' => '5', 'quantity' => '1000']],
            'too many digits'  => [['product_id' => '12345678901', 'quantity' => '1']],
            'nested array'     => [['product_id' => ['1'], 'quantity' => '1']],
            'missing quantity' => [['product_id' => '5']],
        ];
    }

    public function test_list_is_capped(): void
    {
        $many = array_fill(0, 80, ['product_id' => '1', 'quantity' => '1']);
        self::assertCount(Trusteed_Multi_Add_Handler::MAX_LINE_ITEMS, Trusteed_Multi_Add_Handler::parse_items($many));
    }

    public function test_forwarded_args_ignore_array_values(): void
    {
        $out = Trusteed_Multi_Add_Handler::forwarded_query_args([
            Trusteed_Cart_Bridge::AGENT_ID_PARAM => ['x'],
            Trusteed_Cart_Bridge::AGENT_TOKEN_PARAM => 'a.b.c',
        ]);
        self::assertArrayNotHasKey(Trusteed_Cart_Bridge::AGENT_ID_PARAM, $out);
        self::assertSame('a.b.c', rawurldecode($out[Trusteed_Cart_Bridge::AGENT_TOKEN_PARAM]));
    }

    public function test_only_the_three_known_params_are_read_from_the_request(): void
    {
        $saved = $_GET;
        $_GET  = [
            Trusteed_Cart_Bridge::AGENT_ID_PARAM    => 'did:web:a.example',
            Trusteed_Cart_Bridge::AGENT_TOKEN_PARAM => ['no'],
            Trusteed_Cart_Bridge::ORIGIN_PARAM      => 'cualquier-cosa',
            'otro'                                  => 'secreto',
            'items'                                 => ['1'],
        ];
        $out = Trusteed_Multi_Add_Handler::read_forwardable_params();
        $_GET = $saved;
        self::assertSame([
            Trusteed_Cart_Bridge::AGENT_ID_PARAM => 'did:web:a.example',
            Trusteed_Cart_Bridge::ORIGIN_PARAM   => '1',
        ], $out);
    }

    public function test_a_did_encoded_twice_is_decoded_before_it_is_kept(): void
    {
        $saved = $_GET;
        $_GET  = [Trusteed_Cart_Bridge::AGENT_ID_PARAM => 'did%3Aweb%3Aa.example'];
        $out   = Trusteed_Multi_Add_Handler::read_forwardable_params();
        $_GET  = $saved;
        self::assertSame([Trusteed_Cart_Bridge::AGENT_ID_PARAM => 'did:web:a.example'], $out);
    }

    public function test_array_flag_never_reaches_sanitize_key(): void
    {
        // En PHP 8 + WP 6.0 sanitize_key(array) lanza TypeError: se comprueba en un proceso con stub estricto.
        $code = 'define("ABSPATH","/x/"); function wp_unslash($v){return $v;} function absint($v){return abs((int)$v);}'
            . 'function sanitize_key(string $k): string { return strtolower($k); }'
            . 'function map_deep($v,$c){return $v;} class Trusteed_Cart_Bridge { const MAX_LINE_ITEMS=50; const AGENT_ID_PARAM="a"; const AGENT_TOKEN_PARAM="t"; const ORIGIN_PARAM="o"; }'
            . 'require "' . __DIR__ . '/../../includes/class-multi-add-handler.php";'
            . '$_GET = ["agenticmcp_multi_add" => ["1"], "items" => "x"]; (new Trusteed_Multi_Add_Handler())->maybe_handle(); echo "ok";';
        $out = [];
        exec(escapeshellarg(PHP_BINARY) . ' -r ' . escapeshellarg($code) . ' 2>&1', $out);
        self::assertSame('ok', implode("\n", $out));
    }

    public function test_maybe_handle_ignores_a_non_scalar_flag_and_bad_items(): void
    {
        $get = $_GET;
        try {
            $_GET = [Trusteed_Multi_Add_Handler::FLAG_PARAM => ['1'], 'items' => 'x'];
            (new Trusteed_Multi_Add_Handler())->maybe_handle();
            $_GET = [Trusteed_Multi_Add_Handler::FLAG_PARAM => '1', 'items' => 'not-an-array'];
            (new Trusteed_Multi_Add_Handler())->maybe_handle();
            $this->addToAssertionCount(1); // llegar aquí = sin fatal ni salida
        } finally {
            $_GET = $get;
        }
    }
}
