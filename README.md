**English** | [Español](README.es.md) | [Français](README.fr.md) | [Deutsch](README.de.md)

# Trusteed for WooCommerce

[![CI](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/actions/workflows/ci.yml/badge.svg)](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/actions/workflows/ci.yml)

Check your store first: <https://trusteed.xyz/en/audit> · Agencies and integrators: <https://trusteed.xyz/en/partners>

AI agents such as ChatGPT or Claude can now shop for people. This plugin lets you decide what an agent may do in your store, and keeps a signed record of what it did where a receipt is issued.

Trusteed never holds your money and never sees card numbers: payments go to your own accounts through your own payment methods. The plugin is free.

## What you get

- **Your rules, checked at your checkout.** Set limits on amounts and quantities, block products, categories or digital goods for agents, restrict countries and business hours, and decide how far an agent may go. At checkout the plugin asks Trusteed to check your rules.
- **Your approval when you want it.** A rule can pause a purchase made through Trusteed until you approve it under **My sales → To approve**. In your store's own checkout, that rule rejects the purchase of an agent that identifies itself.
- **Signed receipts, where one is issued.** A Trust Receipt is signed by Trusteed and any later change to it is detected. Whether a receipt is issued depends on how the purchase was made and on your store's settings. The receipts issued are listed under **My sales → AI Sales** and each one can be downloaded as a ZIP file. A receipt is a verifiable record of what was done and of what your rules decided. It does not show who the agent or the buyer is, and it is not a qualified electronic signature or timestamp, so on its own it is not ready-made evidence for a bank or a court.
- **A clear view of agent activity.** See which agents visited, what they tried to do and through which channel. Mark an agent as blocked, to watch, or allowed again; your rules apply that choice at checkout.
- **A check of what agents actually see.** **Trust → Agent readiness** compares what your store advertises with what it actually answers, and says what could not be checked and why.

### Where each part stands

| State | What |
|-------|------|
| Available | Catalog discovery for agents (search, categories, product details) and catalog sync |
| With guided support | Rules at checkout, approval of purchases, signed receipts, WebMCP checkout tools for browser agents |
| Planned | The **Enforce** mode of the browser-agent signature setting (see below) |
| In testing (no real money) | Payments that an agent settles itself through Trusteed (x402, ACP, PayPal) |

## Video guide

[English](https://youtu.be/GygOzOj7U7A) · [Español (Spanish)](https://youtu.be/oEEeFR15Rm4)

## Requirements

| Component | Version |
|-----------|---------|
| WordPress | 6.6 or newer (tested up to 7.2) |
| WooCommerce | 8.0 or newer (tested up to 11.0) |
| PHP | 8.1 or newer |

Your store must be reachable over HTTPS, and permalinks must not be set to "Plain". The plugin declares compatibility with WooCommerce High-Performance Order Storage (HPOS) and the Cart/Checkout Blocks. You also need a Trusteed account; if you do not have one, connecting creates it for you.

## Install

1. In WordPress: **Plugins → Add New**, search for "Trusteed for WooCommerce", click **Install Now**, then **Activate**.
2. Alternatively, download the `.zip` from the [latest release](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases/latest) and use **Plugins → Add New → Upload Plugin**.

To build the zip yourself:

```bash
git clone https://github.com/Trusteedxyz/agentic-commerce-woocommerce.git
cd agentic-commerce-woocommerce
bash build-zip.sh
```

## Connect your store

1. Open the **Trusteed** menu in your WordPress admin. Until the store is connected, the panel shows a link, **WooCommerce → Trusteed**, to the connection page.
2. Enter your Trusteed email and a password and click **Connect my store**. If you do not have an account yet, one is created. A new password needs at least 10 characters with upper- and lowercase letters, a number and a symbol. An account that signs in with Google has no password and cannot use this form.
3. The page shows **Connected** and your store's MCP endpoint. **Test connection** checks the link.
4. Your catalog is not sent at the moment you connect. It is sent in the background after the plugin's next hourly check-in, and again whenever you change a product. To send it right away, click **Sync catalog now**. Background tasks rely on your site's scheduled tasks (Action Scheduler or WP-Cron) running.

Reconnecting a store that already exists in Trusteed: use **Connect with API key**. It cannot create a new store. If Trusteed asks you to prove you control the domain, the plugin publishes a temporary token at `/.well-known/amcp-verify.txt` for a few minutes while you reconnect.

The full walkthrough is in [`docs/MERCHANT_INSTALLATION_GUIDE.md`](docs/MERCHANT_INSTALLATION_GUIDE.md).

## What agents can do in your store

- Search your products, browse your categories and read product details, including the variations of variable products. These tools are served by Trusteed from the catalog the plugin keeps in sync.
- Build a cart and hand the shopper to your normal WooCommerce checkout, where your own payment methods take the payment.
- Read a short guide on your own site, `/llms.txt`, that explains how an agent buys from you. The plugin serves it only when the store is connected and nothing else already answers at that address. It also mirrors the discovery documents Trusteed generates for your store (`/.well-known/ucp`, `/.well-known/ucp-capabilities.json`, `/.well-known/agent-card.json`) on your own domain, cached for 5 minutes. Your web server must pass `/.well-known/` requests to WordPress.

If you want orders that an agent closes to be created in your store directly, see **Agent orders** below. It is off unless you turn it on.

## Your panel

Everything lives in the **Trusteed** menu in your WordPress admin:

| Menu | What you do there |
|------|-------------------|
| **Home** | Protection status, trust and agent activity at a glance |
| **My sales** | Your orders, **AI Sales** (agent purchases with their receipt, when one was issued), **To approve**, and the **Operation record** of a purchase, step by step |
| **Agents** | Which agents arrived; block one, mark it to watch, or let it buy again |
| **My rules** | Switch rules on or off and choose how far agents may go: **Quote without charging**, **Purchase with approval** or **Delegated purchase**. Each step shows its own state in the panel |
| **Payment methods** | Choose the payment methods you accept from agents, including the Stripe or PayPal account you already use in WooCommerce. Methods not available yet are marked "Coming soon" |
| **Trust** | Overview, **Agent readiness** and security and audit |
| **Settings** | General, Checkout, Certification and WebMCP, and the **Agencies with access** tab, which appears only when Trusteed offers it for your store: see which agencies can view your store's data and withdraw their access whenever you like |

<!-- Screenshots to retake from a demonstration store for the 7-entry menu: Home, My sales (To approve), Agents, My rules (trust step), Payment methods, Trust (Agent readiness), Settings. -->

### Agent readiness

**Trust → Agent readiness** ("Can AI agents buy here?") shows three separate views and never merges them into one score: **What others say** (independent tools, quoted as they publish them), **What you promise vs. what you do**, and **What we've seen** (agents that visited and what they tried). Anything that could not be checked is shown as not checked, with the reason.

## Optional settings

Open **WooCommerce → Trusteed** (the connection page; **Settings → General** in the panel links to it) and look for **Checkout protection**:

| Setting | Default | What it does |
|---------|---------|--------------|
| If Trusteed does not answer | **Block (recommended)** | An AI agent that cannot be checked does not get through. Shoppers are not blocked because of it. **Allow and record**: the checkout usually goes through and the missed check is recorded; an agent whose identity cannot be verified is still stopped. Meant for a short trial. Changing it takes effect after you deactivate and activate the plugin. |
| Browser agents with a signature | **Observe** | Checks the signature of an AI agent that browses your site and records the result, changing nothing. **Enforce** is shown in the setting but only takes effect once Trusteed enables full signature verification (Planned). **Off** does not check signatures. |
| WebMCP checkout tools | **Off** | Adds tools to your checkout page for AI agents that browse your site. They never place the order or charge: the buyer confirms. |
| Agent orders | **Off** | Lets Trusteed request shipping rates and create orders in your store for AI agents, through three protected connections (`/quote`, `/orders`, `/orders/{id}/paid`). A payment is only marked as paid once your own Stripe or PayPal account confirms it; otherwise the order is put **On hold** for you to review. Payments that an agent settles itself are in testing (no real money). |

Also on that page: **Returns and withdrawal page**. Choose the published page where your store explains returns and the right of withdrawal. If you choose none, the plugin uses the WooCommerce "Refund and returns" page (WooCommerce → Settings → Advanced) if it is published.

When an AI assistant buys through Trusteed, the order gets a private note, visible only to you and your team, with when the approval was recorded. The note contains no personal data.

## If Trusteed cannot be reached

Each checkout check waits at most 5 seconds. If Trusteed does not answer, the plugin applies a limited set of your store-wide rules locally (for example a maximum order amount or blocked countries), using a signed copy of your rules downloaded in the last few minutes, if one is available. What happens to an agent's checkout then depends on **If Trusteed does not answer**. An outage does not by itself hold a shopper's checkout; only a store-wide rule you set for everyone, and that the plugin can apply locally, can.

## What leaves your store

All requests use HTTPS and go to Trusteed's API (`api.trusteed.xyz` unless your install is configured otherwise), except the payment checks described below. The complete list, with what each request carries and when it happens, is under **External services** in [`readme.txt`](readme.txt). In short:

- **Catalog**: for each published product, its id, name, SKU, price and sale price, currency, stock status and quantity, link, description and short description (tags stripped), categories, images (URL and alt text), tags, type, and for variable products their variations. Not customer data and not the order history.
- **At every checkout, including ordinary customers' checkouts with no AI agent involved**: the data needed to check your rules: cart total, currency, number of items, coupon codes, each line's product id, quantity and unit price, product categories, billing and shipping country, the payment method id, and signals such as "digital good" or "gift card". Not the customer's name, email, phone or street address.
- **When an order is marked Completed**, for every order and not only those of agents: the order id and number, currency, total, creation and completion dates, and, for agent orders, the Trusteed reference. No customer data.
- **When an agent order is placed, refunded or cancelled, or its checks could not run**: the agent identifier, the order id, and the total and currency of a new order.
- **Once an hour**: a check-in with your tax display settings and the address, title and last-modified date of your published Terms, Privacy and Returns pages. If the last full catalog sync is more than about 4.5 hours old, a full sync is queued.
- **Once a day, when settings change and when that checkbox changes state in the WebMCP bridge settings**: a signed report of the plugin version, which cart signals it provides, whether Agent orders is on and whether the bridge's «Catalog and score for browser agents» setting is on. That setting belongs to the separate WebMCP bridge plugin and is off by default; this plugin does not change it, it only reports its state. If your store server's clock is off by more than 10 minutes, Trusteed does not turn that setting on until the time is corrected; turning it off always applies.
- **If you turn on the Stripe or PayPal option under Payment methods**: your Stripe key or PayPal credentials, sent from your server to Trusteed when you turn it on and again if those credentials change. Off by default. We recommend a restricted Stripe key (`rk_…`) with only "PaymentIntents: Write". Trusteed only accepts restricted keys (an `sk_` key is rejected). To stop sharing it, use the deactivate button in the panel and revoke the key in Stripe.
- **If you use Agent orders**: your store asks Stripe or PayPal directly, with your own credentials, whether the payment was received.

Disconnecting or uninstalling also tells Trusteed to deactivate your store.

## Disconnect and uninstall

- **Disconnect store** (on the connection page) ends the connection: your API key expires, the store is marked inactive so agents can no longer reach it, and the plugin removes its stored credentials. The catalog data already synced is kept so that reconnecting restores the store without a full sync; to have it erased, see our [Privacy Policy](https://trusteed.xyz/en/privacy).
- **Deactivating** the plugin stops it from running but does not disconnect the store. Disconnect first.
- **Uninstalling** asks Trusteed to deactivate the store (if it cannot be reached, the uninstall goes on) and then removes all of the plugin's settings and stored secrets from your WordPress database.

## Troubleshooting

The plugin writes its diagnostics to **WooCommerce → Status → Logs**, source `trusteed`. Keys, tokens, authorization headers, passwords and email addresses are masked, and debug lines are only written when `WP_DEBUG` is on. If the catalog does not arrive, check that your site's scheduled tasks run, or click **Sync catalog now**.

## FAQ

**Does Trusteed take payments?** No. Your payment methods take the payment, into your own accounts. Trusteed never sees card numbers.

**Which agents work?** Agents that support the Model Context Protocol (MCP), for example Claude or ChatGPT, or ones built with LangChain, CrewAI or the Vercel AI SDK.

**Does it slow down my store?** Your shop pages do not wait for Trusteed. At checkout, the plugin asks Trusteed to check your rules and waits at most 5 seconds. Catalog changes are sent in the background, and there is one check-in per hour.

**Does customer data leave my store?** The plugin does not send customers' names, email addresses, phone numbers or street addresses. It does send the billing and shipping country and the cart at checkout, and the totals of completed orders: see "What leaves your store".

## Support

- Email: support@trusteed.xyz
- Issues: [GitHub](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/issues)
- Security reports: see [SECURITY.md](SECURITY.md)
- Security acknowledgements: see [SECURITY.md](SECURITY.md)

## Changelog

Every version: [CHANGELOG.md](CHANGELOG.md).

## License

GPL-2.0-or-later. See [LICENSE](LICENSE) for full text.
