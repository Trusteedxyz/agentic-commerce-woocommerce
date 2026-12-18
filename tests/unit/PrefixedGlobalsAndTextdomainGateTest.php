<?php

declare(strict_types=1);

/**
 * B6 + B9 (wp.org, Plugin Check):
 *  - B9: los ficheros que se ejecutan en ámbito global (uninstall.php y la vista spa-mount.php) sólo
 *    declaran variables con prefijo `trusteed_` (`$section` la aporta quien incluye la vista).
 *  - B6: sin `load_plugin_textdomain` (wp.org carga las traducciones por sí mismo desde WP 4.6).
 */

use PHPUnit\Framework\TestCase;

final class PrefixedGlobalsAndTextdomainGateTest extends TestCase
{
    private const ROOT = __DIR__ . '/../..';

    /** @return list<string> */
    private function assignedVars(string $file): array
    {
        $src  = (string) file_get_contents(self::ROOT . '/' . $file);
        $vars = [];
        $t    = token_get_all($src);
        foreach ($t as $i => $tok) {
            if (is_array($tok) && T_VARIABLE === $tok[0]) {
                // Asignación `$x =` o `foreach (... as $x)`.
                $next = $i + 1;
                while (isset($t[$next]) && is_array($t[$next]) && T_WHITESPACE === $t[$next][0]) {
                    ++$next;
                }
                $prev = $i - 1;
                while (isset($t[$prev]) && is_array($t[$prev]) && T_WHITESPACE === $t[$prev][0]) {
                    --$prev;
                }
                $isAssign = isset($t[$next]) && '=' === $t[$next];
                $isAs     = isset($t[$prev]) && is_array($t[$prev]) && T_AS === $t[$prev][0];
                if ($isAssign || $isAs) {
                    $vars[] = $tok[1];
                }
            }
        }
        return array_values(array_unique($vars));
    }

    /** @dataProvider globalScopeFiles */
    public function test_global_scope_files_only_declare_prefixed_variables(string $file): void
    {
        $bad = array_values(array_filter($this->assignedVars($file), static fn(string $v): bool => 0 !== strpos($v, '$trusteed_') && 0 !== strpos($v, '$agenticmcp_')));
        $this->assertSame([], $bad, "$file declara variables globales sin prefijo");
    }

    /** @return array<string,array{string}> */
    public static function globalScopeFiles(): array
    {
        return ['uninstall' => ['uninstall.php'], 'spa-mount' => ['includes/admin/views/spa-mount.php']];
    }

    public function test_plugin_does_not_call_load_plugin_textdomain(): void
    {
        $hits = [];
        $it   = new RecursiveIteratorIterator(new RecursiveDirectoryIterator(self::ROOT . '/includes', FilesystemIterator::SKIP_DOTS));
        foreach (array_merge([self::ROOT . '/trusteed-for-woocommerce.php'], iterator_to_array($it)) as $f) {
            if ('php' === pathinfo((string) $f, PATHINFO_EXTENSION) && false !== strpos((string) file_get_contents((string) $f), 'load_plugin_textdomain(')) {
                $hits[] = (string) $f;
            }
        }
        $this->assertSame([], $hits);
        $plugin = (string) file_get_contents(self::ROOT . '/includes/class-plugin.php');
        $this->assertStringNotContainsString('load_textdomain', $plugin);
    }
}
