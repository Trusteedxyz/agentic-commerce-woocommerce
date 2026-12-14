<?php

declare(strict_types=1);

/**
 * R048 (bienes digitales) — el plugin debe ENVIAR `_digital_good_types`.
 *
 * El helper `Trusteed_Cart_Signals::r048_digital_good_types()` existía y estaba
 * probado, pero nadie lo llamaba: el contexto que se manda al evaluador nunca
 * llevaba la señal, así que la regla que el panel «Mis reglas» ofrece no podía
 * dispararse. Como `Trusteed_Checkout_Enforcer` depende de los globales vivos de
 * WooCommerce (ver OrganicCheckoutUniversalRulesTest), se comprueba el cableado
 * contra el fuente real, y el comportamiento del helper con la forma exacta del
 * item que construye el enforcer.
 */

use PHPUnit\Framework\TestCase;

if (!defined('ABSPATH')) {
    define('ABSPATH', '/tmp/abspath-stub/');
}

require_once __DIR__ . '/../../includes/class-cart-signals.php';

final class DigitalGoodsSignalWiringTest extends TestCase
{
    private function read(string $rel): string
    {
        $src = file_get_contents(__DIR__ . '/../../includes/' . $rel);
        $this->assertIsString($src);
        return $src;
    }

    public function test_enforcer_writes_digital_good_types_from_the_helper(): void
    {
        $src = $this->read('class-checkout-enforcer.php');
        $this->assertStringContainsString(
            "\$context['cartAttributes']['_digital_good_types']",
            $src
        );
        $this->assertStringContainsString('Trusteed_Cart_Signals::r048_digital_good_types( $items )', $src);
    }

    public function test_item_signal_carries_is_virtual_for_virtual_and_downloadable(): void
    {
        $src = $this->read('class-checkout-enforcer.php');
        $this->assertStringContainsString("'is_virtual'", $src);
        $this->assertStringContainsString('$product->is_virtual()', $src);
        $this->assertStringContainsString('$product->is_downloadable()', $src);
    }

    public function test_reporter_declares_the_signal_it_now_writes(): void
    {
        $this->assertContains(
            '_digital_good_types',
            Trusteed_Capabilities_Reporter_Stub::declared($this->read('class-capabilities-reporter.php'))
        );
    }

    public function test_helper_flags_a_virtual_item_as_downloadable(): void
    {
        $this->assertSame(
            'downloadable',
            Trusteed_Cart_Signals::r048_digital_good_types([['type' => 'simple', 'is_virtual' => true]])
        );
        $this->assertSame(
            '',
            Trusteed_Cart_Signals::r048_digital_good_types([['type' => 'simple', 'is_virtual' => false]])
        );
    }
}

/** Lee la lista literal de `signals_provided()` sin cargar el reporter (necesita globales de WP). */
final class Trusteed_Capabilities_Reporter_Stub
{
    /** @return string[] */
    public static function declared(string $src): array
    {
        $start = strpos($src, 'function signals_provided()');
        $body = substr($src, (int) $start);
        $end = strpos($body, ');');
        preg_match_all("/'(_[a-z0-9_]+)'/", substr($body, 0, (int) $end), $m);
        return $m[1];
    }
}
