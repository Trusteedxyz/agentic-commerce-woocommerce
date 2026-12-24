<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

/**
 * El lector clásico `MO` de WordPress rechaza un .mo cuya tabla hash apunta a 0: debe apuntar al final de la tabla de
 * traducciones (cabecera: magic, rev, N, O, T, S, H). Se comprobó además con el lector `MO` real y con gettext de Python.
 */
final class TranslationMoHeaderTest extends TestCase
{
    private const MO = __DIR__ . '/../../languages/trusteed-for-woocommerce-es_ES.mo';

    public function test_the_hash_table_offset_is_the_end_of_the_translation_table(): void
    {
        $h = unpack('Vmagic/Vrev/Vn/Vo/Vt/Vs/Vh', (string) substr((string) file_get_contents(self::MO), 0, 28));
        self::assertSame(0x950412de, $h['magic']);
        self::assertSame(28, $h['o']);
        self::assertSame(28 + 8 * $h['n'], $h['t']);
        self::assertSame(0, $h['s'], 'sin tabla hash');
        self::assertSame($h['t'] + 8 * $h['n'], $h['h'], 'el final de la tabla de traducciones, no 0');
    }

    public function test_the_catalog_carries_the_buyer_message_in_spanish(): void
    {
        $en = 'We could not complete your order right now. If you are shopping yourself, please try again in a little while. If it keeps happening, contact the store.';
        $es = 'No hemos podido completar tu pedido ahora mismo. Si estás comprando tú, vuelve a intentarlo dentro de un rato. Si sigue ocurriendo, contacta con la tienda.';
        $mo = (string) file_get_contents(self::MO);
        self::assertStringContainsString($en . "\0", $mo);
        self::assertStringContainsString($es . "\0", $mo);
    }
}
