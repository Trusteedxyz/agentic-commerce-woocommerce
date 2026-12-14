<?php

declare(strict_types=1);

/**
 * App Store remediation follow-up (2026-07-11) — cross-language conformance
 * test. Loads the SAME fixture consumed by
 * packages/shared/src/enforcement/__tests__/offline-safety-valve-conformance.test.ts
 * and asserts Trusteed_Offline_Safety_Valve_Evaluator matches the canonical TS
 * evaluators for every vector.
 */

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', '/tmp/abspath-stub/' );
}

require_once __DIR__ . '/../../includes/class-offline-safety-valve-evaluator.php';

use PHPUnit\Framework\TestCase;

final class OfflineSafetyValveConformanceTest extends TestCase
{
    private function loadFixture(): array
    {
        $path = __DIR__ . '/../../../../shared/src/enforcement/__fixtures__/offline-safety-valve-conformance.json';
        if (!is_file($path)) {
            self::markTestSkipped('fixture compartido de packages/shared ausente: solo existe en el monorepo');
        }
        $json = json_decode((string) file_get_contents($path), true);
        $this->assertIsArray($json);
        return $json['vectors'];
    }

    public function testFixtureHasVectorsForEveryImplementedRule(): void
    {
        $vectors = $this->loadFixture();
        $codes = array_unique(array_map(static fn($v) => $v['ruleCode'], $vectors));
        sort($codes);
        $this->assertSame(
            ['R014', 'R018', 'R019', 'R020', 'R025', 'R027', 'R028', 'R029', 'R030'],
            $codes
        );
    }

    /**
     * @dataProvider vectorProvider
     */
    public function testVectorMatchesExpectation(array $vector): void
    {
        if ([] === $vector) {
            self::markTestSkipped('fixture compartido de packages/shared ausente: solo existe en el monorepo');
        }
        $rules = [
            [
                'ruleCode' => $vector['ruleCode'],
                'enabled'  => true,
                'params'   => $vector['params'],
            ],
        ];
        $result = Trusteed_Offline_Safety_Valve_Evaluator::evaluate(
            $rules,
            $vector['orderContext'],
            $vector['cartAttributes']
        );

        if ($vector['expectedMatch']) {
            $this->assertNotNull(
                $result,
                "vector '{$vector['id']}' ({$vector['ruleCode']}) expected a BLOCK but got ALLOW"
            );
            $this->assertSame($vector['ruleCode'], $result['ruleCode']);
        } else {
            $this->assertNull(
                $result,
                "vector '{$vector['id']}' ({$vector['ruleCode']}) expected ALLOW but got BLOCK: " . ($result['reason'] ?? '')
            );
        }
    }

    public static function vectorProvider(): array
    {
        $path = __DIR__ . '/../../../../shared/src/enforcement/__fixtures__/offline-safety-valve-conformance.json';
        if (!is_file($path)) {
            // Un proveedor no puede saltar: entrega un caso vacío que el test omite.
            return ['sin fixture' => [[]]];
        }
        $json = json_decode((string) file_get_contents($path), true);
        $cases = [];
        foreach ($json['vectors'] as $vector) {
            $cases[$vector['id']] = [$vector];
        }
        return $cases;
    }
}
