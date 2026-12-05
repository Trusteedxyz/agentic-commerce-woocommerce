<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

/**
 * Gate: el plugin registra SÓLO a través de Trusteed_Logger (WooCommerce logger).
 * `error_log()` / var_dump / print_r reaparecidos en includes/ ponen esto en rojo
 * (QIT los marca y además se saltan el saneado del logger).
 */
final class NoErrorLogInIncludesGateTest extends TestCase
{
    private const FORBIDDEN = ['error_log', 'trigger_error', 'var_dump', 'print_r', 'var_export'];

    /** @return array<string,string> */
    public static function offenders(string $root): array
    {
        $found = [];
        $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root . '/includes', FilesystemIterator::SKIP_DOTS));
        $files = [];
        foreach ($it as $f) {
            if ('php' === $f->getExtension()) {
                $files[] = $f->getPathname();
            }
        }
        $files[] = $root . '/trusteed-for-woocommerce.php';
        $files[] = $root . '/uninstall.php';
        foreach ($files as $path) {
            $tokens = array_values(array_filter(
                token_get_all((string) file_get_contents($path)),
                static fn($tok): bool => !is_array($tok) || !in_array($tok[0], [T_COMMENT, T_DOC_COMMENT, T_WHITESPACE], true)
            ));
            foreach ($tokens as $i => $tok) {
                if (!is_array($tok) || (T_STRING !== $tok[0] && T_NAME_FULLY_QUALIFIED !== $tok[0])) {
                    continue;
                }
                $name = strtolower(ltrim($tok[1], '\\'));
                $prev = $tokens[$i - 1] ?? null;
                $next = $tokens[$i + 1] ?? null;
                $is_member_or_decl = is_array($prev) && in_array($prev[0], [T_OBJECT_OPERATOR, T_DOUBLE_COLON, T_FUNCTION, T_NEW, T_CONST], true);
                if (in_array($name, self::FORBIDDEN, true) && '(' === $next && !$is_member_or_decl) {
                    $found[substr($path, strlen($root) + 1)] = $name;
                    break;
                }
            }
        }
        return $found;
    }

    public function test_no_error_log_in_plugin_sources(): void
    {
        self::assertSame([], self::offenders(dirname(__DIR__, 2)));
    }

    /** @dataProvider mutations */
    public function test_the_gate_detects_each_forbidden_call(string $call): void
    {
        $tmp = sys_get_temp_dir() . '/trusteed-gate-' . bin2hex(random_bytes(4));
        mkdir($tmp . '/includes', 0777, true);
        file_put_contents($tmp . '/includes/x.php', "<?php\nfunction f() { " . $call . " }\n");
        file_put_contents($tmp . '/trusteed-for-woocommerce.php', "<?php\n");
        file_put_contents($tmp . '/uninstall.php', "<?php\n");
        try {
            self::assertArrayHasKey('includes/x.php', self::offenders($tmp), $call);
        } finally {
            @unlink($tmp . '/includes/x.php');
            @unlink($tmp . '/trusteed-for-woocommerce.php');
            @unlink($tmp . '/uninstall.php');
            @rmdir($tmp . '/includes');
            @rmdir($tmp);
        }
    }

    public static function mutations(): array
    {
        return [
            'error_log'           => ["error_log( 'boom' );"],
            'error_log spaced'    => ["error_log ( 'boom' );"],
            'ERROR_LOG upper'     => ["ERROR_LOG('boom');"],
            'fully qualified'     => ["\\error_log('boom');"],
            'comment between'     => ["error_log /* x */ ('boom');"],
            'trigger_error'       => ["trigger_error('boom');"],
            'Trigger_Error mixed' => ["Trigger_Error ('boom', E_USER_WARNING);"],
            'var_dump'            => ["var_dump(\$a);"],
            'print_r'             => ["print_r(\$a);"],
            'print_r return'      => ["\$x = print_r(\$a, true);"],
            'var_export'          => ["var_export(\$a, true);"],
        ];
    }

    public function test_methods_and_comments_named_like_them_are_not_flagged(): void
    {
        $tmp = sys_get_temp_dir() . '/trusteed-gate-' . bin2hex(random_bytes(4));
        mkdir($tmp . '/includes', 0777, true);
        file_put_contents($tmp . '/includes/x.php', "<?php\n// error_log(\nclass A { public function error_log() {} }\n\$a->print_r(); A::var_dump();\n");
        file_put_contents($tmp . '/trusteed-for-woocommerce.php', "<?php\n");
        file_put_contents($tmp . '/uninstall.php', "<?php\n");
        try {
            self::assertSame([], self::offenders($tmp));
        } finally {
            @unlink($tmp . '/includes/x.php');
            @unlink($tmp . '/trusteed-for-woocommerce.php');
            @unlink($tmp . '/uninstall.php');
            @rmdir($tmp . '/includes');
            @rmdir($tmp);
        }
    }
}
