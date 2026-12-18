<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-agent-discovery.php';

final class AgentDiscoveryTest extends TestCase
{
    public function test_llms_txt_points_to_the_mcp_and_warns_about_the_web_channel(): void
    {
        $txt = Trusteed_Agent_Discovery::build_llms_txt('Xurés Demo', 'https://trusteed.xyz/xures/mcp');

        $this->assertStringStartsWith('# Xurés Demo', $txt);
        $this->assertStringContainsString('MCP endpoint: https://trusteed.xyz/xures/mcp', $txt);
        $this->assertStringContainsString('create_cart', $txt);
        $this->assertStringContainsString('it carries no agent TrustReceipt and, unless the agent signs its requests, no verifiable agent identity; the merchant may treat it as a human purchase.', $txt);
        $this->assertStringContainsString('says what this store asks of a checkout made through these tools.', $txt);
    }

    public function test_llms_txt_gives_the_checkout_endpoint_and_the_current_sequence(): void
    {
        $txt = Trusteed_Agent_Discovery::build_llms_txt('Xurés Demo', 'https://api.trusteed.xyz/xures/mcp/discovery');

        $this->assertStringContainsString('Discovery MCP endpoint: https://api.trusteed.xyz/xures/mcp/discovery', $txt);
        $this->assertStringContainsString('Checkout MCP endpoint: https://api.trusteed.xyz/xures/mcp/checkout', $txt);
        // Orden: credencial -> producto -> carrito -> envío -> preview_checkout -> complete_checkout.
        $order = array('create_agent_credential', 'search_products', 'create_cart', 'get_shipping_rates', 'select_shipping_option', 'preview_checkout', 'complete_checkout');
        $last  = -1;
        foreach ($order as $tool) {
            $pos = strpos($txt, $tool);
            $this->assertNotFalse($pos, $tool);
            $this->assertGreaterThan($last, $pos, $tool);
            $last = $pos;
        }
        $this->assertStringContainsString('get_checkout_conditions', $txt);
        $this->assertStringContainsString('guest_mandate_required', $txt);
        $this->assertStringContainsString('- If preview_checkout returns approval_url, give that link to the buyer. On that page the buyer sees the items, the total and the payment option, and approves. Then call await_checkout_approval if it is in the tool list, and complete_checkout once the approval is reported. If the store needs a further confirmation, complete_checkout says so in next_action: follow it.', $txt);
        $this->assertStringContainsString('Never ask for card numbers or wallet keys', $txt);
        $this->assertStringContainsString('Do not tell the buyer a total is final when total_is_final is false', $txt);
        $this->assertStringNotContainsString('quote_checkout', $txt);
        foreach (array('total_is_final', 'tax_status', 'payment_options', 'approval_url', 'await_checkout_approval', 'next_action', 'get_shipping_rates with the buyer\'s delivery address') as $needle) {
            $this->assertStringContainsString($needle, $txt, $needle);
        }
        $this->assertStringContainsString('create_agent_credential (where the store accepts guest agent purchases)', $txt);
        $this->assertStringContainsString('Where guest purchases are not accepted, checkout needs an OAuth 2.1 client-credentials token registered in advance for the agent operator.', $txt);
        $this->assertStringContainsString('A preview is a quote, not an order: the order is placed at complete_checkout.', $txt);
        $this->assertStringContainsString('may need the buyer\'s spending limit (payment mandate); without it the answer is guest_mandate_required. The mandate limits what the agent may spend; it does not show that the buyer agreed.', $txt);
    }

    public function test_llms_txt_omits_the_checkout_endpoint_when_it_cannot_be_derived(): void
    {
        $txt = Trusteed_Agent_Discovery::build_llms_txt('Xurés Demo', 'https://trusteed.xyz/xures/mcp');
        $this->assertStringNotContainsString('Checkout MCP endpoint', $txt);
    }

    public function test_llms_txt_falls_back_to_a_name_when_the_site_has_none(): void
    {
        $this->assertStringStartsWith('# Store', Trusteed_Agent_Discovery::build_llms_txt('  ', 'https://x/mcp'));
    }

    public function test_only_the_exact_own_path_is_served(): void
    {
        $this->assertTrue(Trusteed_Agent_Discovery::is_llms_request('/llms.txt', '/llms.txt'));
        $this->assertTrue(Trusteed_Agent_Discovery::is_llms_request('/tienda/llms.txt', '/tienda/llms.txt'));
        $this->assertFalse(Trusteed_Agent_Discovery::is_llms_request('/llms.txt/', '/llms.txt'));
        $this->assertFalse(Trusteed_Agent_Discovery::is_llms_request('/otra/llms.txt', '/llms.txt'));
        $this->assertFalse(Trusteed_Agent_Discovery::is_llms_request('/llms.txt', ''));
    }

    public function test_not_connected_store_publishes_nothing(): void
    {
        update_option('agenticmcp_store_slug', '');
        update_option('agenticmcp_mcp_endpoint', '');
        $this->assertSame('', (new Trusteed_Agent_Discovery())->mcp_endpoint());

        update_option('agenticmcp_store_slug', 'xures');
        update_option('agenticmcp_mcp_endpoint', 'https://api.trusteed.xyz/xures/mcp/discovery');
        $this->assertSame('https://api.trusteed.xyz/xures/mcp/discovery', (new Trusteed_Agent_Discovery())->mcp_endpoint());

        // Guardado por un alta anterior a 2.5.5: el /mcp unificado está retirado (410), se publica su sucesor.
        update_option('agenticmcp_mcp_endpoint', 'https://api.trusteed.xyz/xures/mcp');
        $this->assertSame('https://api.trusteed.xyz/xures/mcp/discovery', (new Trusteed_Agent_Discovery())->mcp_endpoint());

        update_option('agenticmcp_store_slug', '');
        update_option('agenticmcp_mcp_endpoint', '');
    }
}
