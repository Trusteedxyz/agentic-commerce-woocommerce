<?php

declare(strict_types=1);

/**
 * B8 (wp.org): se retira la ruta REST de notificaciones de plan (`/billing-webhook`).
 * Nada en el plugin la usaba. La clase ya no existe ni se enlaza, y la ruta no se registra.
 * uninstall.php conserva la limpieza de las opciones antiguas.
 */

use PHPUnit\Framework\TestCase;

final class NoBillingWebhookRouteTest extends TestCase
{
    private const ROOT = __DIR__ . '/../..';

    public function test_the_class_file_is_gone_and_not_loaded(): void
    {
        $this->assertFileDoesNotExist(self::ROOT . '/includes/class-billing-webhooks.php');
        $plugin = (string) file_get_contents(self::ROOT . '/includes/class-plugin.php');
        $this->assertStringNotContainsString('billing', strtolower($plugin));
        $this->assertFalse(class_exists('Trusteed_Billing_Webhooks', false));
    }

    public function test_no_route_named_billing_webhook_is_registered_by_the_plugin(): void
    {
        $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator(self::ROOT . '/includes', FilesystemIterator::SKIP_DOTS));
        $hits = [];
        foreach ($it as $f) {
            if ('php' === $f->getExtension() && false !== strpos((string) file_get_contents((string) $f), 'billing-webhook')) {
                $hits[] = $f->getFilename();
            }
        }
        $this->assertSame([], $hits);
        $this->assertStringNotContainsString('billing-webhook', (string) file_get_contents(self::ROOT . '/readme.txt'));
    }

    public function test_uninstall_still_cleans_the_old_billing_options(): void
    {
        $u = (string) file_get_contents(self::ROOT . '/uninstall.php');
        $this->assertStringContainsString('agenticmcp_webhook_secret', $u);
    }
}
