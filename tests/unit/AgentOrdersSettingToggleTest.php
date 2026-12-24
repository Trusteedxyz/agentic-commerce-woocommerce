<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/AgentOrdersFakes.php';
require_once __DIR__ . '/../../includes/class-agent-request-auth.php';
require_once __DIR__ . '/../../includes/class-payment-verifier.php';
require_once __DIR__ . '/../../includes/class-payref-lock.php';
require_once __DIR__ . '/../../includes/class-cart-bridge.php';
require_once __DIR__ . '/../../includes/class-enforcement-api-client.php';
require_once __DIR__ . '/../../includes/class-offline-safety-valve-evaluator.php';
require_once __DIR__ . '/../../includes/class-agent-event-webhook.php';
require_once __DIR__ . '/../../includes/class-multi-add-handler.php';
require_once __DIR__ . '/../../includes/class-cart-signals.php';
require_once __DIR__ . '/../../includes/class-checkout-enforcer.php';
require_once __DIR__ . '/../../includes/class-agent-orders-endpoint.php';

if (!function_exists('current_user_can')) {
    function current_user_can($cap): bool
    {
        return !array_key_exists('__amcp_can', $GLOBALS) || (bool) $GLOBALS['__amcp_can'];
    }
}
if (!function_exists('register_rest_route')) {
    function register_rest_route($ns, $route, $args = [])
    {
        $GLOBALS['__trusteed_test_routes'][] = [$ns, $route, $args];
        return true;
    }
}

/** Interruptor de Ajustes para `trusteed_agent_orders_enabled`: solo el comercio, con nonce y capacidad, solo yes/no. */
final class AgentOrdersSettingToggleTest extends TestCase
{
    private const OPT = 'trusteed_agent_orders_enabled';

    protected function setUp(): void
    {
        $GLOBALS['__amcp_options_store']   = [];
        $GLOBALS['__trusteed_test_routes'] = [];
        unset($GLOBALS['__amcp_can']);
    }

    protected function tearDown(): void
    {
        unset($GLOBALS['__amcp_can']);
    }

    private function post(string $value, string $nonce = 'good-nonce'): array
    {
        return ['trusteed_failure_mode_nonce' => $nonce, 'trusteed_agent_orders_enabled' => $value];
    }

    private function endpoint(): Trusteed_Agent_Orders_Endpoint
    {
        return new Trusteed_Agent_Orders_Endpoint(new Trusteed_Test_Woo_Port(), fn(): string => 's', fn(): int => 1);
    }

    public function test_valid_nonce_and_capability_saves_yes_then_no(): void
    {
        $this->assertTrue(Trusteed_Agent_Orders_Endpoint::save_setting($this->post('yes')));
        $this->assertSame('yes', get_option(self::OPT, 'no'));
        $this->assertTrue(Trusteed_Agent_Orders_Endpoint::save_setting($this->post('no')));
        $this->assertSame('no', get_option(self::OPT, 'no'));
    }

    public function test_invalid_nonce_is_rejected(): void
    {
        $this->assertFalse(Trusteed_Agent_Orders_Endpoint::save_setting($this->post('yes', 'bad-nonce')));
        $this->assertSame('no', get_option(self::OPT, 'no'));
    }

    public function test_missing_nonce_is_rejected(): void
    {
        $this->assertFalse(Trusteed_Agent_Orders_Endpoint::save_setting(['trusteed_agent_orders_enabled' => 'yes']));
        $this->assertSame('no', get_option(self::OPT, 'no'));
    }

    public function test_without_manage_woocommerce_is_rejected(): void
    {
        $GLOBALS['__amcp_can'] = false;
        $this->assertFalse(Trusteed_Agent_Orders_Endpoint::save_setting($this->post('yes')));
        $this->assertSame('no', get_option(self::OPT, 'no'));
    }

    /** @dataProvider invalidValues */
    public function test_only_yes_or_no_are_accepted(string $value): void
    {
        $GLOBALS['__amcp_options_store'][self::OPT] = 'yes';
        $this->assertFalse(Trusteed_Agent_Orders_Endpoint::save_setting($this->post($value)));
        $this->assertSame('yes', get_option(self::OPT, 'no'), 'un valor inválido no cambia lo guardado');
    }

    public static function invalidValues(): array
    {
        return [['on'], ['1'], ['true'], ['YES'], [''], ['yes; drop']];
    }

    public function test_field_absent_does_not_touch_the_option(): void
    {
        $GLOBALS['__amcp_options_store'][self::OPT] = 'yes';
        $this->assertFalse(Trusteed_Agent_Orders_Endpoint::save_setting(['trusteed_failure_mode_nonce' => 'good-nonce']));
        $this->assertSame('yes', get_option(self::OPT, 'no'));
    }

    public function test_default_is_no_and_registers_no_routes(): void
    {
        $ep = $this->endpoint();
        $this->assertFalse($ep->is_enabled());
        $ep->register_routes();
        $this->assertCount(0, $GLOBALS['__trusteed_test_routes']);
    }

    public function test_saving_yes_makes_is_enabled_register_the_three_routes(): void
    {
        Trusteed_Agent_Orders_Endpoint::save_setting($this->post('yes'));
        $ep = $this->endpoint();
        $this->assertTrue($ep->is_enabled());
        $ep->register_routes();
        $this->assertSame(['/quote', '/orders', '/orders/(?P<id>\d+)/paid'], array_column($GLOBALS['__trusteed_test_routes'], 1));
    }

    public function test_stale_tab_with_unchanged_select_does_not_touch_the_option(): void
    {
        // Pestaña abierta cuando estaba en `no`; otra pestaña la puso en `yes`; esta se guarda sin tocar el select.
        $GLOBALS['__amcp_options_store'][self::OPT] = 'yes';
        $post = $this->post('no') + ['trusteed_agent_orders_original' => 'no'];
        $this->assertFalse(Trusteed_Agent_Orders_Endpoint::save_setting($post));
        $this->assertSame('yes', get_option(self::OPT, 'no'));
    }

    public function test_changing_the_select_saves_even_with_original_present(): void
    {
        $post = $this->post('yes') + ['trusteed_agent_orders_original' => 'no'];
        $this->assertTrue(Trusteed_Agent_Orders_Endpoint::save_setting($post));
        $this->assertSame('yes', get_option(self::OPT, 'no'));
    }

    public function test_array_values_are_rejected_without_warnings(): void
    {
        $this->assertFalse(Trusteed_Agent_Orders_Endpoint::save_setting(['trusteed_failure_mode_nonce' => ['good-nonce'], 'trusteed_agent_orders_enabled' => 'yes']));
        $this->assertFalse(Trusteed_Agent_Orders_Endpoint::save_setting(array_replace($this->post('yes'), ['trusteed_agent_orders_enabled' => ['yes']])));
        $this->assertSame('no', get_option(self::OPT, 'no'));
        // Un `original` no escalar se ignora (sin aviso) y el valor válido se guarda.
        $this->assertTrue(Trusteed_Agent_Orders_Endpoint::save_setting($this->post('yes') + ['trusteed_agent_orders_original' => ['no']]));
    }

    public function test_settings_form_reflects_state_escapes_and_saves_inside_the_nonce_block(): void
    {
        $src = (string) file_get_contents(__DIR__ . '/../../includes/class-settings.php');
        $this->assertStringContainsString('name="trusteed_agent_orders_enabled"', $src);
        $this->assertStringContainsString('name="trusteed_agent_orders_original" value="<?php echo $orders_on ? \'yes\' : \'no\'; ?>"', $src);
        $this->assertStringContainsString("get_option( Trusteed_Agent_Orders_Endpoint::OPTION_ENABLED, 'no' )", $src);
        $this->assertStringContainsString('selected( $orders_on, true )', $src);
        // Todo texto visible sale por esc_html_e; nada se imprime sin escapar en la fila.
        $row = substr($src, (int) strpos($src, "'Agent orders'"), 2200);
        $this->assertSame(0, preg_match('/<\?php\s+_e\(/', $row));
        $this->assertStringContainsString("esc_html_e( 'Agent orders'", $src);
        // save_setting va después de la verificación de nonce y antes de cerrar ese bloque (el `if` de nonce).
        $nonce = (int) strpos($src, "wp_verify_nonce( \$nonce, 'trusteed_failure_mode_save' )");
        $save  = (int) strpos($src, 'Trusteed_Agent_Orders_Endpoint::save_setting(');
        $end   = (int) strpos($src, "\$this->save_returns_page();");
        $this->assertTrue($nonce > 0 && $nonce < $save && $save < $end, 'save_setting dentro del bloque con nonce');
    }
}
