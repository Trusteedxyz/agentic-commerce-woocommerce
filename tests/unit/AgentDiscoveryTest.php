<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-agent-discovery.php';

if ( ! function_exists( 'get_bloginfo' ) ) {
    function get_bloginfo( $show = '' ) {
        return 'Xurés Demo';
    }
}

final class AgentDiscoveryTest extends TestCase
{
    public function test_llms_txt_points_to_the_mcp_and_warns_about_the_web_channel(): void
    {
        $txt = Trusteed_Agent_Discovery::build_llms_txt('Xurés Demo', 'https://trusteed.xyz/xures/mcp');

        $this->assertStringStartsWith('# Xurés Demo', $txt);
        $this->assertStringContainsString('MCP endpoint: https://trusteed.xyz/xures/mcp', $txt);
        $this->assertStringContainsString('create_cart', $txt);
        $this->assertStringContainsString('it carries no verifiable agent identity and no agent TrustReceipt, and the merchant may treat it as a human purchase.', $txt);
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
        // La frase del OAuth ya no cierra Steps: vive en la linea Credentials.
        $this->assertStringContainsString('then preview_checkout.' . "\n", $txt);
        $this->assertStringNotContainsString('Where guest purchases are not accepted', $txt);
        $this->assertStringContainsString('A preview is a quote, not an order: the order is placed at complete_checkout.', $txt);
        $this->assertStringContainsString('may need the buyer\'s spending limit (payment mandate); without it the answer is guest_mandate_required. The mandate limits what the agent may spend; it does not show that the buyer agreed.', $txt);
    }

    public function test_llms_txt_has_the_credentials_line_and_the_purchase_skill_in_the_buy_section(): void
    {
        foreach (array(false, true) as $webmcp) {
            $txt = Trusteed_Agent_Discovery::build_llms_txt('Xurés Demo', 'https://api.trusteed.xyz/xures/mcp/discovery', $webmcp);
            $this->assertStringContainsString("- Credentials: a store on the platform's guest-checkout list issues a 24-hour guest credential with create_agent_credential, valid for that store only. Any other store needs an OAuth 2.1 client-credentials token registered in advance for the agent operator; how to get one: https://trusteed.xyz/auth.md. The sandbox key of the Trusteed demo store is for trying a whole purchase with simulated payments (no real money).", $txt);
            $skill = "- Purchase skill (step-by-step guide to buying through Trusteed's tools, Agent Skills format): https://trusteed.xyz/skills/buy-on-trusteed/SKILL.md";
            $this->assertStringContainsString($skill, $txt);
            $this->assertGreaterThan(strpos($txt, '## Buy as an agent'), strpos($txt, $skill));
            $this->assertLessThan(strpos($txt, '## Buying through the website'), strpos($txt, $skill));
            $this->assertGreaterThan(strpos($txt, 'Steps:'), strpos($txt, 'Credentials:'));
        }
    }

    public function test_llms_txt_without_webmcp_has_no_browser_section(): void
    {
        $txt = Trusteed_Agent_Discovery::build_llms_txt('Xurés Demo', 'https://trusteed.xyz/xures/mcp');
        $this->assertStringContainsString('> Store connected to Trusteed. AI agents should buy through the MCP checkout tools, not by pressing the buttons of this website.', $txt);
        $this->assertStringNotContainsString('WebMCP', $txt);
        $this->assertStringContainsString('A purchase made by driving this website (its add-to-cart buttons or checkout form) bypasses the agent flow: it carries no verifiable agent identity and no agent TrustReceipt, and the merchant may treat it as a human purchase.', $txt);
    }

    public function test_llms_txt_with_webmcp_adds_the_browser_section_and_the_variant_sentences(): void
    {
        $txt = Trusteed_Agent_Discovery::build_llms_txt('Xurés Demo', 'https://trusteed.xyz/xures/mcp', true);
        $this->assertStringContainsString('> Store connected to Trusteed. AI agents can buy through the MCP checkout tools or, inside a browser, through the WebMCP tools of this website.', $txt);
        $this->assertStringContainsString("## Browser agents (WebMCP)\n\n- This website registers WebMCP tools in its pages for agents that run inside the browser. Use them rather than pressing buttons or filling forms by hand; the browser lists the tools each page offers.\n- Where the page offers checkout tools, complete_checkout does not place the order: it returns the checkout page, where the buyer reviews the order and confirms.\n- Outside a browser, or where the page offers no tools, buy through the MCP checkout tools above.\n\n## Buying through the website", $txt);
        $this->assertStringContainsString("\n\nPlacing an order by hand carries no verifiable agent identity and no agent TrustReceipt.\n", $txt);
    }

    protected function tearDown(): void
    {
        update_option('trusteed_webmcp_checkout_tools', 'off');
        update_option('agenticmcp_store_slug', '');
        update_option('agenticmcp_mcp_endpoint', '');
    }

    public function test_webmcp_bridge_active_without_store_slug_is_not_enabled(): void
    {
        // El puente no pinta nada sin store_slug (agenticmcpstores-webmcp-bridge.php, enqueue): no se anuncian tools que no hay.
        $this->assertFalse(Trusteed_Agent_Discovery::webmcp_enabled(fn() => array('store_slug' => '', 'api_key' => '')));
        $this->assertFalse(Trusteed_Agent_Discovery::webmcp_enabled(fn() => array('store_slug' => '  ')));
        // El puente usa empty(): «0» cuenta como vacio.
        $this->assertFalse(Trusteed_Agent_Discovery::webmcp_enabled(fn() => array('store_slug' => '0')));
        $this->assertFalse(Trusteed_Agent_Discovery::webmcp_enabled(fn() => array('store_slug' => ' 0 ')));
    }

    public function test_webmcp_bridge_active_with_store_slug_is_enabled(): void
    {
        $this->assertTrue(Trusteed_Agent_Discovery::webmcp_enabled(fn() => array('store_slug' => 'xures')));
    }

    public function test_webmcp_checkout_tools_setting_enables_it_without_bridge_slug(): void
    {
        // class-webmcp-checkout.php::enqueue() no depende de ningun slug.
        update_option('trusteed_webmcp_checkout_tools', 'on');
        $this->assertTrue(Trusteed_Agent_Discovery::webmcp_enabled(fn() => array('store_slug' => '')));
    }

    public function test_the_served_llms_follows_the_webmcp_flag(): void
    {
        update_option('agenticmcp_store_slug', 'xures');
        update_option('agenticmcp_mcp_endpoint', 'https://api.trusteed.xyz/xures/mcp/discovery');
        $discovery = new Trusteed_Agent_Discovery();

        $this->assertStringNotContainsString('WebMCP', $discovery->llms_body());

        update_option('trusteed_webmcp_checkout_tools', 'on');
        $this->assertStringContainsString('## Browser agents (WebMCP)', $discovery->llms_body());
    }

    public function test_webmcp_is_enabled_by_the_checkout_tools_setting(): void
    {
        update_option('trusteed_webmcp_checkout_tools', 'off');
        $this->assertFalse(Trusteed_Agent_Discovery::webmcp_enabled());
        update_option('trusteed_webmcp_checkout_tools', 'on');
        $this->assertTrue(Trusteed_Agent_Discovery::webmcp_enabled());
        update_option('trusteed_webmcp_checkout_tools', 'off');
    }

    public function test_closing_paragraph_never_compares_with_the_tools_above(): void
    {
        foreach (array('https://trusteed.xyz/xures/mcp', 'https://api.trusteed.xyz/xures/mcp/discovery') as $endpoint) {
            foreach (array(false, true) as $webmcp) {
                $txt = Trusteed_Agent_Discovery::build_llms_txt('Xurés Demo', $endpoint, $webmcp);
                $this->assertStringNotContainsString('instead of through the tools above', $txt);
                $this->assertStringContainsString('carries no verifiable agent identity and no agent TrustReceipt', $txt);
                $this->assertSame($webmcp, str_contains($txt, "TrustReceipt.\n"), 'solo la variante WebMCP termina en TrustReceipt.');
            }
        }
        $with = Trusteed_Agent_Discovery::build_llms_txt('X', 'https://x/mcp', true);
        $this->assertStringContainsString("\n\nPlacing an order by hand carries no verifiable agent identity and no agent TrustReceipt.\n", $with);
        $this->assertStringNotContainsString('Placing an order by hand carries no verifiable agent identity and no agent TrustReceipt,', $with);
        $this->assertStringEndsWith("TrustReceipt.\n", $with);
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
