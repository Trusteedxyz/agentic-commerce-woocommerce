<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-cart-signals.php';
require_once __DIR__ . '/../../includes/class-cart-bridge.php';
require_once __DIR__ . '/../../includes/class-classic-meta-persister.php';
require_once __DIR__ . '/../../includes/class-enforcement-api-client.php';
require_once __DIR__ . '/../../includes/class-offline-safety-valve-evaluator.php';
require_once __DIR__ . '/../../includes/class-agent-event-webhook.php';
require_once __DIR__ . '/../../includes/class-multi-add-handler.php';
require_once __DIR__ . '/../../includes/class-browser-agent-signature.php';
require_once __DIR__ . '/../../includes/class-checkout-enforcer.php';

/** El filtro de la cookie de precio no puede tocar una cookie firmada válida y sí quita lo que no es base64. */
final class PriceSnapCookieReadTest extends TestCase
{
    protected function tearDown(): void
    {
        $_COOKIE = [];
    }

    public function test_a_valid_signed_cookie_passes_the_filter_untouched_and_still_verifies(): void
    {
        $key    = bin2hex(random_bytes(32));
        $prices = ['100' => 1500, '200' => 2500];
        $cookie = Trusteed_Cart_Signals::build_price_snap_cookie($prices, $key);
        $_COOKIE['amcp_price_snap_7'] = $cookie;
        $read = Trusteed_Checkout_Enforcer::read_price_snap_cookie(7);
        self::assertSame($cookie, $read);
        self::assertSame($prices, Trusteed_Cart_Signals::verify_price_snap($read, $key));
    }

    public function test_a_missing_or_array_cookie_is_empty_and_tags_are_stripped(): void
    {
        $_COOKIE['amcp_price_snap_7'] = 'ab<script>cd</script>==';
        self::assertSame('abcd==', Trusteed_Checkout_Enforcer::read_price_snap_cookie(7));
        $_COOKIE['amcp_price_snap_8'] = ['x'];
        self::assertSame('', Trusteed_Checkout_Enforcer::read_price_snap_cookie(8));
        self::assertSame('', Trusteed_Checkout_Enforcer::read_price_snap_cookie(9));
    }
}
