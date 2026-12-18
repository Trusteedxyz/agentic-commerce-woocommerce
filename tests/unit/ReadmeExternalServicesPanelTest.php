<?php

declare(strict_types=1);

/**
 * wp.org G6/G7: «External services» declara las llamadas que el panel hace desde el navegador a la API de Trusteed
 * y el informe de soporte (campos verificados contra SupportTicketButton.tsx y la ruta embed-support del monorepo).
 */

use PHPUnit\Framework\TestCase;

final class ReadmeExternalServicesPanelTest extends TestCase
{
    private function section(): string
    {
        $src = (string) file_get_contents(__DIR__ . '/../../readme.txt');
        $a   = (int) strpos($src, '== External services ==');
        return substr($src, $a, (int) strpos($src, '== Source code ==') - $a);
    }

    public function test_support_report_is_declared_with_its_real_fields_and_links(): void
    {
        $s = $this->section();
        $this->assertStringContainsString('**Support report (only if you send it).**', $s);
        $this->assertStringContainsString('`POST /v1/embed/support/report`', $s);
        foreach (['platform', 'full address', 'up to the last 10', 'unhandled promise rejections', 'Nothing is sent unless you submit the form'] as $m) {
            $this->assertStringContainsString($m, $s);
        }
    }

    /** @dataProvider panelGroups */
    public function test_each_panel_endpoint_group_is_declared(string $needle): void
    {
        $this->assertStringContainsString($needle, $this->section());
    }

    /** @return array<string,array{string}> */
    public static function panelGroups(): array
    {
        $n = [
            '/v1/embed/trust/', '/v1/embed/merchant/stats', '/v1/embed/merchant/orders', '/v1/embed/merchant/agents',
            '/v1/embed/merchant/hitl/', '/v1/embed/merchant/buyer-approvals', '/v1/embed/merchant/rules',
            '/v1/embed/merchant/config', '/v1/embed/merchant/checkout/config', '/v1/embed/merchant/readiness/',
            '/v1/embed/merchant/nlweb/', '/v1/embed/merchant/taxonomy/search', '/v1/embed/merchant/agency-links',
            '/v1/embed/agent-readiness/', '/v1/embed/merchant/payment-methods/', '/v1/public/rule-params-meta',
            '/v1/embed/support/report',
        ];
        return array_combine($n, array_map(static fn(string $x): array => [$x], $n));
    }

    public function test_manual_payment_method_connect_is_declared_as_sent_from_the_browser(): void
    {
        $this->assertStringContainsString('type into the connection form', $this->section());
    }
}
