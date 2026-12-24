<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

/**
 * El paquete de WordPress.org no lleva .po/.mo ni load_plugin_textdomain; el de GitHub sí. Una sola copia del código:
 * el único `load_plugin_textdomain` del plugin está entre marcas y `build-zip.sh --wporg` las recorta.
 */
final class WporgPackageTranslationsTest extends TestCase
{
    private const ROOT = __DIR__ . '/../..';

    public function test_the_only_load_plugin_textdomain_call_sits_between_the_builder_markers(): void
    {
        $hits = 0;
        foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator(self::ROOT . '/includes')) as $f) {
            if ($f->isFile() && 'php' === $f->getExtension()) {
                $code = (string) file_get_contents($f->getPathname());
                $hits += substr_count($code, 'load_plugin_textdomain(');
                if (str_contains($code, 'load_plugin_textdomain(')) {
                    self::assertMatchesRegularExpression('~BEGIN bundled-translations[^;]*?load_plugin_textdomain\(.*?END bundled-translations~s', $code);
                }
            }
        }
        self::assertSame(1, $hits);
        self::assertStringContainsString('load_plugin_textdomain', (string) file_get_contents(self::ROOT . '/includes/class-plugin.php'));
    }

    public function test_the_builder_strips_translations_only_in_the_wporg_variant(): void
    {
        $sh = (string) file_get_contents(self::ROOT . '/build-zip.sh');
        self::assertStringContainsString('--wporg', $sh);
        self::assertStringContainsString('rm -f "${STAGE}"/languages/*.po "${STAGE}"/languages/*.mo', $sh);
        self::assertStringContainsString("/BEGIN bundled-translations/,/END bundled-translations/d", $sh);
        self::assertStringContainsString('if [ "${WPORG}" = "1" ]', $sh);
        self::assertFileExists(self::ROOT . '/languages/trusteed-for-woocommerce.pot');
    }

    public function test_the_wporg_builder_requires_both_markers_checks_php_and_runs_the_wordpress_rules_gate(): void
    {
        $b = (string) file_get_contents(__DIR__ . '/../../build-zip.sh');
        self::assertStringContainsString("grep -c 'BEGIN bundled-translations'", $b);
        self::assertStringContainsString("grep -c 'END bundled-translations'", $b);
        self::assertStringContainsString('SUFFIX="-wporg"', $b, 'el sufijo va en el nombre del zip, no en la carpeta');
        self::assertStringContainsString('tools/phpcs/check-package.sh', $b);
        $gate = (string) file_get_contents(__DIR__ . '/../../tools/phpcs/check-package.sh');
        self::assertStringContainsString('php -l', $gate);
        self::assertStringContainsString('phpcs', $gate);
        self::assertStringNotContainsString('--warning-severity=0 || true', $gate);
        self::assertStringContainsString('set -euo pipefail', $gate);
    }

    public function test_the_wporg_readme_claims_match_the_package_and_the_signature_text_matches_the_code(): void
    {
        $b = (string) file_get_contents(__DIR__ . '/../../build-zip.sh');
        self::assertStringContainsString('The plugin is written in English. Once it is in the WordPress.org directory, translations can be added at translate.wordpress.org.', $b);
        self::assertStringContainsString("bundled translations' \"\${RM}\")\" != \"1\"", $b, 'falla si no encuentra la linea del historial');
        self::assertStringContainsString('Changed: This package does not include translation files; they can be added at translate.wordpress.org once the plugin is in the directory.', $b);
        self::assertStringContainsString('* Changed: The plugin keeps loading its bundled translations', (string) file_get_contents(__DIR__ . '/../../readme.txt'), 'el historial del fichero no se reescribe');
        $readme = (string) file_get_contents(__DIR__ . '/../../readme.txt');
        self::assertStringContainsString('Spanish (es_ES) is bundled with the plugin', $readme, 'solo el zip de WordPress.org lo cambia');
        $line = '';
        foreach (explode("\n", $readme) as $l) {
            if (str_contains($l, '**Browser-agent signature**')) {
                $line = $l;
            }
        }
        self::assertNotSame('', $line);
        self::assertStringNotContainsString('Content-Digest', $line, 'ya no se manda');
        foreach (Trusteed_Browser_Agent_Signature::QUERY_PARAMS as $param) {
            self::assertStringContainsString($param, $line, "el readme enumera $param");
        }
        self::assertStringContainsString('utm_*', $line);
        self::assertStringNotContainsString('content-digest', implode(',', Trusteed_Browser_Agent_Signature::ALLOWED_HEADERS));
    }
}
