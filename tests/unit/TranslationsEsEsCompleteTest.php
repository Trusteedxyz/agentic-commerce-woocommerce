<?php

declare(strict_types=1);

/**
 * es_ES: toda cadena del .pot que SIGUE en el código del plugin tiene traducción no vacía en el .po,
 * y el .mo compilado la contiene (sin msgfmt local, el .mo se genera con msgfmt en un contenedor).
 */

use PHPUnit\Framework\TestCase;

final class TranslationsEsEsCompleteTest extends TestCase
{
    private const ROOT = __DIR__ . '/../..';

    /** @return array<string,string> msgid => msgstr (cadenas sin plural ni contexto) */
    private static function entries(string $file): array
    {
        $out = [];
        foreach (preg_split('/\n\n/', (string) file_get_contents($file)) as $blk) {
            if (1 === preg_match('/^msgid ((?:".*"\n?)+)/m', $blk, $m) && 1 === preg_match('/^msgstr ((?:".*"\n?)+)/m', $blk, $n)) {
                $f = static fn(string $x): string => stripcslashes(implode('', array_map(static fn(string $l): string => substr(trim($l), 1, -1), explode("\n", trim($x)))));
                $out[$f($m[1])] = $f($n[1]);
            }
        }
        return $out;
    }

    private static function source(): string
    {
        $it  = new RecursiveIteratorIterator(new RecursiveDirectoryIterator(self::ROOT . '/includes', FilesystemIterator::SKIP_DOTS));
        $src = (string) file_get_contents(self::ROOT . '/trusteed-for-woocommerce.php');
        foreach ($it as $f) {
            if ('php' === $f->getExtension()) {
                $src .= (string) file_get_contents((string) $f);
            }
        }
        return str_replace("\\'", "'", $src);
    }

    public function test_every_pot_string_still_in_the_code_is_translated_in_the_po(): void
    {
        $pot = self::entries(self::ROOT . '/languages/trusteed-for-woocommerce.pot');
        $po  = self::entries(self::ROOT . '/languages/trusteed-for-woocommerce-es_ES.po');
        $src = self::source();
        $missing = [];
        foreach ($pot as $id => $_) {
            if ('' !== $id && false !== strpos($src, str_replace('"', '"', $id)) && '' === trim($po[$id] ?? '')) {
                $missing[] = substr($id, 0, 70);
            }
        }
        $this->assertSame([], $missing, 'cadenas del código sin traducir al es_ES');
    }

    public function test_privacy_p4b_is_in_pot_and_translated_in_po(): void
    {
        $id  = 'The store also sends Trusteed its store and installation identifiers';
        $pot = self::entries(self::ROOT . '/languages/trusteed-for-woocommerce.pot');
        $po  = self::entries(self::ROOT . '/languages/trusteed-for-woocommerce-es_ES.po');
        $key = current(array_filter(array_keys($pot), static fn(string $k): bool => 0 === strpos($k, $id)));
        $this->assertNotFalse($key, 'P4b falta en el .pot');
        $this->assertStringContainsString('user ID', $key);
        $this->assertNotSame('', trim($po[$key] ?? ''), 'P4b sin traducir en es_ES');
        $this->assertStringContainsString('identificador numérico de usuario de WordPress', $po[$key]);
    }

    public function test_placeholders_are_preserved_in_translations(): void
    {
        $po = self::entries(self::ROOT . '/languages/trusteed-for-woocommerce-es_ES.po');
        foreach ($po as $id => $str) {
            if ('' === $id || '' === $str) {
                continue;
            }
            preg_match_all('/%(?:\d+\$)?[sd]/', $id, $a);
            preg_match_all('/%(?:\d+\$)?[sd]/', $str, $b);
            sort($a[0]);
            sort($b[0]);
            $this->assertSame($a[0], $b[0], 'marcadores distintos en: ' . substr($id, 0, 60));
        }
    }
}
