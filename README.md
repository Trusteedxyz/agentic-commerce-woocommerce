**English** | [Español](README.es.md) | [Français](README.fr.md) | [Deutsch](README.de.md)

# Trusteed Agentic Commerce for WooCommerce

AI agents are a new kind of online shopper. With Trusteed, the network that connects businesses and agents, they can buy from your store on your terms.

- Set your business rules: who can buy, up to what amount, which categories you don't offer to agents, price limits, stock levels that protect you from fraudulent agents, and more.
- Get signed receipts. Each agent purchase made over MCP through Trusteed produces a cryptographically signed, verifiable receipt in which any later change to its contents is detected, and that records what the agent actually did, a verifiable record of the signed context of the operation (it does not prove the agent's identity). It is not yet a *qualified* signature or timestamp, so on its own it isn't ready-made dispute evidence for a bank or court.
- See what agents do: how much they spend, what they buy and how often.
- Block agents that look dangerous or cause problems.
- Digital-currency payments through the x402 protocol are in sandbox (test value only); they are not available for real purchases.
- Let agents and merchants trade directly, peer to peer.
- Check whether agents can buy from you. The agent readiness dashboard tests live whether AI agents can actually buy in your store today. It gives three independent views (what others say, what you promise versus what you do, what we've observed), and nothing is scored until it's verified.

## Video guide

A walkthrough of the plugin: install, connect your store and use every panel.

[![English](assets/video-preview-en.gif)](https://youtu.be/GygOzOj7U7A)

[English](https://youtu.be/GygOzOj7U7A) · [Español (Spanish)](https://youtu.be/oEEeFR15Rm4)

## Screenshots

Each panel below maps to an item in the **Trusteed** menu inside WooCommerce.

| Home | Trust Center | My Sales |
|------|--------------|----------|
| ![Home](assets/screenshots/home.png) | ![Trust Center](assets/screenshots/trust-center.png) | ![My Sales](assets/screenshots/my-sales.png) |

| My Rules | Agents | Merchant Center |
|----------|--------|-----------------|
| ![My Rules](assets/screenshots/my-rules.png) | ![Agents](assets/screenshots/agents.png) | ![Merchant Center](assets/screenshots/merchant-center.png) |

| Trust Receipts (My Sales → AI Sales) | Agent Readiness |
|--------------------------------------|------------------|
| ![Trust Receipts](assets/screenshots/ai-receipts.png) | ![Agent Readiness](assets/screenshots/agent-readiness.png) |

Each agent purchase made over MCP through Trusteed produces a cryptographically signed, verifiable trust receipt, a record in which any later change is detected, listed under **My Sales → AI Sales**. Click a row to see the details: agent ID, tool called, input and output hashes, JWS. You can also download the receipt as a ZIP file. The export is a verifiable record of the signed context of the operation; it does not prove the agent's identity. It's a useful backup if a buyer claims they never placed the order, but on its own it doesn't replace the evidence a bank or court may require in a dispute. Other purchase routes (ACP REST, WebMCP, browser payment) are measured separately. Coverage is measured and published at /status and /api/v1/health (`trust_receipt_coverage`).

## Features

The plugin connects your product catalog to AI shopping agents through the **Model Context Protocol (MCP)**, an open standard created by Anthropic. It never processes payments or touches sensitive customer data. Checkout always happens in your native WooCommerce checkout.

- MCP tools for agents: `search_products`, `browse_categories`, `get_product_details` and `create_cart`, which sends the shopper to the native WooCommerce checkout.
- Automatic catalog sync. Products sync through WooCommerce hooks when you create, update or delete them, stock changes included, and you can run a full manual sync from the settings page. Only public catalog data leaves your store (titles, descriptions, prices, images, categories, stock), never customer PII, orders or payment info.
- Agent token verification: `create_cart` passes the agent's JWS token on to checkout, so signature and replay verification (R002) runs in the normal flow.
- Enforcement gate (HITL): configurable human-in-the-loop approval for high-value agent orders.
- SSRF hardening: the API base that carries your credentials must be HTTPS on an exact host allowlist. Cloud IMDS addresses (`169.254.0.0/16`, `100.100.100.200`, `metadata.google.internal`), IPv6 unique-local (`fc00::/7`) and link-local (`fe80::/10`) are blocked in every environment. Loopback and RFC1918 addresses only work behind the explicit `TRUSTEED_ALLOW_LOCAL_API_BASE` dev opt-in, which is off by default.
- Fail-closed defaults: nothing is dispatched when the enforcement secret is empty, and reconnecting requires proof that you own the domain, which protects against cross-merchant takeover.

## Compatibility

| Component | Supported |
|-----------|-----------|
| WordPress | 6.0 – 7.0 |
| WooCommerce | 8.0 – 11.0 |
| PHP | 7.4+ (tested on 8.0–8.3) |

## Requirements

- WordPress 6.0+ with WooCommerce 8.0+
- PHP 7.4 or newer
- A Trusteed account ([sign up free at trusteed.xyz](https://trusteed.xyz))

## Installation

### Manual upload (recommended)

1. **Download the installable `.zip`** from the latest GitHub Release:
   [**⬇ Latest release: trusteed-agentic-commerce-woocommerce-&lt;version&gt;.zip**](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases/latest)
   or browse all versions at the [Releases page](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases).
2. In your WordPress admin: **Plugins → Add New → Upload Plugin**.
3. Select the downloaded `.zip` file and click **Install Now**.
4. Click **Activate**.

### From source (build the zip yourself)

```bash
git clone https://github.com/Trusteedxyz/agentic-commerce-woocommerce.git
cd agentic-commerce-woocommerce
bash build-zip.sh        # outputs dist/trusteed-agentic-commerce-woocommerce-<version>.zip
```

## Configuration

1. Log in to your WordPress **Admin**.
2. Go to **WooCommerce → Trusteed** (or the **Trusteed** menu item).
3. Enter your Trusteed email and password and click **Connect my store**. If you don't have an account yet, one is created for you. If you'd rather not use a password, click **Connect with API key** instead and paste your API key from [trusteed.xyz/dashboard/settings](https://trusteed.xyz/dashboard/settings).
4. The plugin registers your store and syncs your catalog. **Test connection** checks the link and **Sync catalog now** runs a full sync whenever you want one.

Once connected, any MCP-compatible agent (Claude, ChatGPT, or a custom one built with LangChain, CrewAI, Vercel AI SDK and similar tools) can search your products, browse categories, read product details and build carts. When the customer is ready to buy, the agent sends them to your native WooCommerce checkout, and your existing gateways (Stripe, PayPal, …) take the payment.

The full merchant walkthrough is in [`docs/MERCHANT_INSTALLATION_GUIDE.md`](docs/MERCHANT_INSTALLATION_GUIDE.md).

## FAQ

**What data is sent?** Only your public product catalog: titles, prices, descriptions, images, categories and stock status. No customer PII, payment data or order history. All communication uses HTTPS.

**Which agents are supported?** Any MCP-compatible agent: Claude (Anthropic), ChatGPT (OpenAI), and custom agents built with LangChain, CrewAI, Vercel AI SDK or any other framework that supports the Model Context Protocol.

**Does it slow down my store?** It adds one request at checkout. The plugin also talks to Trusteed when your catalog changes and when an agent acts on your store. When a customer places an order, whether an agent or a person, the plugin asks Trusteed to evaluate your rules. That request times out after 5 seconds. If Trusteed can't be reached, the plugin applies your rules from the last signed snapshot it pulled. If that isn't possible either, the result follows the `trusteed_failure_mode` option: `enforce` (the default) blocks the order and `observe` allows it.

## The agent readiness dashboard

**Can agents find me?** is a page in your admin panel that answers one
question: when an AI shopping agent visits your store, does it get what you
think it gets?

It never shows a single score. It shows three columns and doesn't average them,
because they answer different questions and can disagree:

| Column | What it is |
| --- | --- |
| **What a third party says** | The verdict of an external scanner, quoted verbatim. We never convert it to a scale of our own: rescaling someone else's grade would mean grading our own exam |
| **Does what you say match what you do?** | 16 checks that compare what your store *advertises* with what it *actually answers*. No external scanner can do this, because it needs your credentials |
| **What we have seen** | Real agent traffic in the selected window: which agents arrived, which tools they used, how far they got and where they failed |

A check that could not run is reported as **not checked**, with the reason. It
is never dropped silently and never counted as a pass. "We could not look" and
"we looked and it was fine" are different answers, and the page tells you which
one you're reading.

### What each check looks at

| Check | What it detects |
| --- | --- |
| C1 | You advertise tools your store does not serve |
| C2 | You advertise a checkout protocol whose endpoint does not answer |
| C3 | The catalogue price is not the price charged |
| C4 | Things are advertised as available when they are not |
| C5 | Your return policy says different things depending on where you look |
| C6 | You advertise as available something that is switched off |
| C7 | Rules switched on that cannot act for lack of data |
| C8 | Your rules observe but do not block |
| C9 | The identification method you advertise does not work |
| C10 | An agent can buy any amount without your confirmation |
| C11 | The point of sale is using expired rules |
| C12 | Operations with no signed receipt |
| C13 | Advertised addresses that do not work |
| C14 | Agents are seeing stale data from your store |
| C15 | Identity credentials about to expire |
| C16 | The delivery time you promise is not the one you meet |

Some checks need more than your settings to run, and the page says so instead of
leaving a gap:

- Needs your store connected (C3, C4, C5, C14): they compare against your real
  catalogue, and without credentials there is nothing to compare with.
- Needs delivered orders (C16): it compares what you promise with what you
  actually met, which can't be done without history.
- Nothing to compare this time: C12, for example, has nothing to check until an
  agent has completed a purchase. That is not a failing grade.

The checks run once a day and the page shows the result **with its date**, so a
verdict from yesterday looks like one from yesterday. A cached "all good"
passed off as current is exactly the kind of self-deception this page exists
to catch.

## Security Acknowledgements

We thank **MD Rabbi Hossain** ([LinkedIn](https://www.linkedin.com/in/csrrabbi/) · [X](https://x.com/csrrabbi)) for a responsible disclosure report against our identity provider, `auth.trusteed.xyz`.

The report's central claim is accurate: our OAuth dynamic client registration endpoint (`/oidc/register`, RFC 7591) accepts requests without a credential. That is deliberate: our MCP connectors, including Claude's, self-register through this endpoint before they can authorize at all, and requiring a credential there would break them. The access it enables is consent phishing, a property of any open dynamic-registration flow rather than unauthenticated access, and it does not reach checkout: our payment path requires a verified agent-identity claim that a token obtained this way does not carry.

Investigating the report surfaced something it did not flag: an OAuth scope (`mcp:admin`) was published across our discovery documents and offered on the consent screen, but no code enforced it: a token holding it carried the exact same privileges as `mcp:read`. That scope has been retired platform-wide. The fix lives in our private API and dashboard, not in this plugin, but we record the credit here as agreed with the reporter.

## Changelog

### 2.5.18

- Added: new "Agencies with access" tab in the panel Settings: you see which agencies can view your store's data, when each one last accessed it and its access log. You can confirm a pending access or withdraw it whenever you want.
- Added: "Sales by agent": the sales agents made in the last 30 days, by agent and by channel. It appears when Trusteed has the data.
- Added: a selector for the trust step of your rules for agents, and the option to block or allow a specific agent.
- Changed: rule amounts are shown in the store currency instead of cents, and the "required field" warning appears only when the field is missing.
- Changed: when a figure cannot be measured, the panel says "not measured" instead of showing 0.
- Changed: clearer wording of agent actions in receipts and in the trust-step and agents screens.
- No database or settings changes: there is nothing to run after updating.

### 2.5.17

- Changed: the "No digital goods for agents" rule (R048) can now fire. The plugin sends Trusteed which cart items are virtual or downloadable (or gift cards), a signal it never sent before, so the rule you pick in "My rules" blocks agent purchases of those products.

### 2.5.16

- Changed: branding cleanup. The admin notice, the Composer metadata and the User-Agent header now use the Trusteed name. This release also contains the changes of 2.5.12 to 2.5.15, which were not published as separate releases.

Full history of every version: [CHANGELOG.md](CHANGELOG.md).

## Support

- Support email: support@trusteed.xyz
- GitHub issues: [github.com/Trusteedxyz/agentic-commerce-woocommerce/issues](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/issues)

## License

GPL-2.0-or-later. See [LICENSE](LICENSE) for full text.
