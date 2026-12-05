<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-agent-order-note.php';

/**
 * AB4 — texto de la nota privada del pedido. Lo que se fija es lo que decidió el análisis de percepción de cliente.
 *
 * El texto fuente va en inglés con `__()` y el text domain del plugin (convención del resto de cadenas); el castellano vive
 * en languages/*.po y .mo. Aquí se prueba el inglés (el stub de `__()` devuelve el original) y que el catálogo español
 * trae las cinco frases, con los mismos marcadores.
 */
final class AgentOrderNoteTest extends TestCase
{
    private const WHEN = '23 Nov 2026 9:04 pm';
    private const LANG = __DIR__ . '/../../languages/';

    /** @return array<string,string> msgid => msgstr del .po (parser mínimo: líneas de una sola cadena). */
    private static function po(string $file): array
    {
        $out = [];
        $id  = null;
        foreach (file(self::LANG . $file, FILE_IGNORE_NEW_LINES) as $line) {
            if (str_starts_with($line, 'msgid "')) {
                $id = stripcslashes(substr($line, 7, -1));
            } elseif (str_starts_with($line, 'msgstr "') && null !== $id) {
                $out[$id] = stripcslashes(substr($line, 8, -1));
                $id       = null;
            }
        }
        return $out;
    }

    /** @return string[] */
    private static function msgids(): array
    {
        return [
            "Trusteed: purchase made by an AI assistant on the customer's behalf.",
            "Approval recorded on %s, through the buyer's approval link.",
            'Approval recorded on %s, during a Trusteed demonstration (test order).',
            'Approval recorded on %s.',
            'Handle it with your usual criteria; this note only gives you context.',
        ];
    }

    public function test_ingles_canal_del_comprador(): void
    {
        $t = Trusteed_Agent_Order_Note::build(['channel' => 'buyer_email_link', 'approved_at' => '2026-11-23T21:04:00Z'], self::WHEN);
        $this->assertSame(
            "Trusteed: purchase made by an AI assistant on the customer's behalf.\n"
            . "Approval recorded on 23 Nov 2026 9:04 pm, through the buyer's approval link.\n"
            . 'Handle it with your usual criteria; this note only gives you context.',
            $t
        );
    }

    public function test_canal_de_demo_se_dice_pedido_de_prueba(): void
    {
        $t = Trusteed_Agent_Order_Note::build(['channel' => 'demo_playground_confirmation', 'approved_at' => '2026-11-23T21:04:00Z'], self::WHEN);
        $this->assertStringContainsString('during a Trusteed demonstration (test order)', $t);
    }

    public function test_canal_desconocido_dice_solo_aprobacion_registrada_sin_inventar_el_medio(): void
    {
        $t = Trusteed_Agent_Order_Note::build(['channel' => 'canal_nuevo', 'approved_at' => '2026-11-23T21:04:00Z'], self::WHEN);
        $this->assertStringContainsString("Approval recorded on 23 Nov 2026 9:04 pm.\n", $t);
        $this->assertStringNotContainsString('link', $t);
        $this->assertStringNotContainsString('email', $t);
    }

    public function test_el_catalogo_espanol_trae_las_cinco_frases_con_sus_marcadores_y_sin_afirmar_de_mas(): void
    {
        $pot = self::po('trusteed-for-woocommerce.pot');
        $es  = self::po('trusteed-for-woocommerce-es_ES.po');
        $mo  = file_get_contents(self::LANG . 'trusteed-for-woocommerce-es_ES.mo');
        foreach (self::msgids() as $id) {
            $this->assertArrayHasKey($id, $pot, "falta en el .pot: $id");
            $this->assertArrayHasKey($id, $es, "falta en el .po: $id");
            $this->assertNotSame('', $es[$id], "sin traducir: $id");
            $this->assertSame(substr_count($id, '%s'), substr_count($es[$id], '%s'), "marcadores distintos: $id");
            $this->assertStringContainsString($id, $mo, "el .mo no trae el msgid: $id");
            $this->assertStringContainsString($es[$id], $mo, "el .mo no trae la traducción: $id");
        }
        $this->assertSame('Trusteed: compra hecha por un asistente de IA en nombre del cliente.', $es[self::msgids()[0]]);
        $this->assertSame('Trátalo con tus criterios habituales; esta nota solo te da contexto.', $es[self::msgids()[4]]);
        $texto = implode(' | ', array_map(static fn($i) => $es[$i], self::msgids()));
        $this->assertDoesNotMatchRegularExpression('/aprobad[oa] por el cliente|reglas de tu tienda|como cualquier otro|solo aporta|correo/iu', $texto);
        $this->assertDoesNotMatchRegularExpression('/did:|jws|eyJ|@|https?:|cs_|pi_/i', $texto);
    }

    public function test_la_nota_no_afirma_lo_que_no_sabemos(): void
    {
        foreach (['buyer_email_link', 'demo_playground_confirmation', 'otro'] as $c) {
            $t = Trusteed_Agent_Order_Note::build(['channel' => $c, 'approved_at' => '2026-11-23T21:04:00Z'], self::WHEN);
            $this->assertDoesNotMatchRegularExpression('/approved by the customer|your store.s rule|any other|only provides/iu', $t, $c);
            $this->assertDoesNotMatchRegularExpression('/did:|jws|eyJ|@|https?:|cs_|pi_/i', $t, $c);
            $this->assertStringStartsWith('Trusteed:', $t);
        }
    }

    public function test_sanitize_solo_deja_canal_simple_y_fecha_legible(): void
    {
        $ok = Trusteed_Agent_Order_Note::sanitize_approval(['channel' => 'buyer_email_link', 'approved_at' => '2026-11-23T21:04:00.000Z', 'x' => 1]);
        $this->assertSame(['channel' => 'buyer_email_link', 'approved_at' => '2026-11-23T21:04:00.000Z'], $ok);
        foreach ([null, 'x', [], ['channel' => 'A B', 'approved_at' => '2026-11-23T21:04:00Z'], ['channel' => 'a', 'approved_at' => 'no']] as $mala) {
            $this->assertNull(Trusteed_Agent_Order_Note::sanitize_approval($mala));
        }
    }
}
