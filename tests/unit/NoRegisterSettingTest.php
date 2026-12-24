<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

/**
 * Ninguna pantalla del plugin guarda por options.php (todo va por AJAX con su nonce), así que `register_setting`
 * sobra: sin `sanitize_callback` es lo que marcó WordPress.org, y poner `sanitize_embed_secret` de callback cifraría
 * dos veces el secreto al llamar a `update_option`. Quitarlo no toca las opciones ya guardadas.
 */
final class NoRegisterSettingTest extends TestCase
{
    /** @return string[] */
    private static function php_files(): array
    {
        $root = dirname(__DIR__, 2);
        $out  = [$root . '/trusteed-for-woocommerce.php', $root . '/uninstall.php'];
        foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root . '/includes')) as $f) {
            if ($f->isFile() && 'php' === $f->getExtension()) {
                $out[] = $f->getPathname();
            }
        }
        return $out;
    }

    public function test_no_file_registers_settings_or_uses_the_settings_api_form(): void
    {
        foreach (self::php_files() as $file) {
            $code = (string) file_get_contents($file);
            self::assertStringNotContainsString('register_setting(', $code, $file);
            self::assertStringNotContainsString('settings_fields(', $code, $file);
            self::assertSame(0, preg_match('~(?<![\w-])options\.php~', $code), $file);
            self::assertStringNotContainsString('sanitize_embed_secret', $code, $file);
        }
    }

    public function test_the_settings_class_no_longer_hooks_register_settings(): void
    {
        $code = (string) file_get_contents(dirname(__DIR__, 2) . '/includes/class-settings.php');
        self::assertStringNotContainsString("'register_settings'", $code);
        self::assertStringNotContainsString('function register_settings', $code);
    }

    public function test_uninstall_still_deletes_the_stored_options_it_always_deleted(): void
    {
        $code = (string) file_get_contents(dirname(__DIR__, 2) . '/uninstall.php');
        self::assertStringContainsString('agenticmcp_api_key', $code);
    }
}
