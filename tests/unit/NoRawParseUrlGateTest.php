<?php

declare(strict_types=1);

/**
 * B5 (wp.org, Plugin Check): `parse_url()` se sustituye por `wp_parse_url()` (misma salida; WP la
 * normaliza entre versiones de PHP). Gate: ningún fichero del plugin llama a `parse_url(` a secas.
 */

use PHPUnit\Framework\TestCase;

final class NoRawParseUrlGateTest extends TestCase
{
    public function test_no_includes_file_calls_raw_parse_url(): void
    {
        $root = realpath(__DIR__ . '/../..');
        $files = array_merge(
            [$root . '/uninstall.php', $root . '/trusteed-for-woocommerce.php'],
            iterator_to_array(new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root . '/includes', FilesystemIterator::SKIP_DOTS)))
        );
        $offenders = [];
        foreach ($files as $f) {
            $f = (string) $f;
            if ('php' !== pathinfo($f, PATHINFO_EXTENSION)) {
                continue;
            }
            // Quita comentarios: sólo importa el código.
            $code = '';
            foreach (token_get_all((string) file_get_contents($f)) as $t) {
                if (is_array($t) && in_array($t[0], [T_COMMENT, T_DOC_COMMENT], true)) {
                    continue;
                }
                $code .= is_array($t) ? $t[1] : $t;
            }
            if (1 === preg_match('/(?<![\w>:])parse_url\s*\(/', $code)) {
                $offenders[] = substr($f, strlen($root) + 1);
            }
        }
        $this->assertSame([], $offenders, 'usan parse_url() en vez de wp_parse_url()');
    }

    public function test_wp_parse_url_stub_matches_parse_url_semantics(): void
    {
        $u = 'https://user@Example.com:8443/a/b?x=1#f';
        $this->assertSame(parse_url($u), wp_parse_url($u));
        $this->assertSame('example.com', strtolower((string) wp_parse_url($u, PHP_URL_HOST)));
        $this->assertSame(8443, wp_parse_url($u, PHP_URL_PORT));
        $this->assertNull(wp_parse_url('/p', PHP_URL_HOST));
    }
}
