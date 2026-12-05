<?php

declare(strict_types=1);

/**
 * P8 (informe A1, 2026-11-23): tras conectar, «MCP Endpoint» salía vacío y la base guardaba una ruta RELATIVA
 * (`/localhost-8091/mcp/discovery`). Un valor relativo o ausente con la tienda ya conectada (slug guardado) se resuelve
 * contra la base de la API en vez de dejar la pantalla en blanco y el llms.txt sin publicar.
 */

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-agent-discovery.php';

final class McpEndpointResolveTest extends TestCase
{
    private const BASE = 'https://api.trusteed.xyz';

    public function test_an_absolute_endpoint_is_kept_as_is(): void
    {
        $this->assertSame(
            'https://api.trusteed.xyz/xures/mcp/discovery',
            Trusteed_Agent_Discovery::resolve_endpoint('xures', 'https://api.trusteed.xyz/xures/mcp/discovery', self::BASE)
        );
    }

    public function test_a_relative_path_is_resolved_against_the_api_base(): void
    {
        $this->assertSame(
            'https://api.trusteed.xyz/localhost-8091/mcp/discovery',
            Trusteed_Agent_Discovery::resolve_endpoint('localhost-8091', '/localhost-8091/mcp/discovery', self::BASE)
        );
        // La base con barra final no duplica la barra.
        $this->assertSame(
            'https://api.trusteed.xyz/x/mcp/discovery',
            Trusteed_Agent_Discovery::resolve_endpoint('x', '/x/mcp/discovery', self::BASE . '/')
        );
    }

    public function test_a_connected_store_with_an_empty_endpoint_gets_the_discovery_bucket_of_its_slug(): void
    {
        $this->assertSame(
            'https://api.trusteed.xyz/xures/mcp/discovery',
            Trusteed_Agent_Discovery::resolve_endpoint('xures', '', self::BASE)
        );
    }

    public function test_without_a_slug_nothing_is_invented(): void
    {
        $this->assertSame('', Trusteed_Agent_Discovery::resolve_endpoint('', '', self::BASE));
        $this->assertSame('', Trusteed_Agent_Discovery::resolve_endpoint('', '/x/mcp/discovery', self::BASE));
    }

    public function test_the_old_unified_mcp_path_is_still_upgraded_to_discovery(): void
    {
        $this->assertSame(
            'https://api.trusteed.xyz/xures/mcp/discovery',
            Trusteed_Agent_Discovery::resolve_endpoint('xures', 'https://api.trusteed.xyz/xures/mcp', self::BASE)
        );
        $this->assertSame(
            'https://api.trusteed.xyz/xures/mcp/discovery',
            Trusteed_Agent_Discovery::resolve_endpoint('xures', '/xures/mcp', self::BASE)
        );
    }

    public function test_a_value_that_is_neither_absolute_nor_a_path_is_not_trusted(): void
    {
        // «javascript:» o texto suelto no se publican: se reconstruye desde el slug.
        $this->assertSame(
            'https://api.trusteed.xyz/xures/mcp/discovery',
            Trusteed_Agent_Discovery::resolve_endpoint('xures', 'javascript:alert(1)', self::BASE)
        );
    }
}
