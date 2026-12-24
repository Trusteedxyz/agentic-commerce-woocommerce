=== Trusteed for WooCommerce ===
Contributors: trusteedxyz
Tags: ai, mcp, agentic-commerce, ai-agents, woocommerce
Requires at least: 6.6
Tested up to: 7.2
Requires PHP: 8.1
Stable tag: 2.5.24
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Decide what AI agents such as Claude or ChatGPT may do in your store: your rules at checkout, your approval when you want it, signed receipts.

== Description ==

AI agents such as ChatGPT or Claude can now shop for people. **Trusteed for WooCommerce** lets you decide what an agent may do in your store, and keeps a signed record of what it did where a receipt is issued. The plugin is free.

Trusteed never holds your money and never sees card numbers: payments go to your own accounts through your own payment methods.

**What you get**

* **Your rules, checked at your checkout.** Set limits on amounts and quantities, block products, categories or digital goods for agents, restrict countries and business hours, and decide how far an agent may go. At checkout the plugin asks Trusteed to check your rules.
* **Your approval when you want it.** A rule can pause a purchase made through Trusteed until you approve it in the Trusteed panel (My sales, To approve). In your store's own checkout, that rule rejects the purchase of an agent that identifies itself.
* **Signed receipts, where one is issued.** A Trust Receipt is signed by Trusteed and any later change to it is detected. Whether a receipt is issued depends on how the purchase was made and on your store's settings. A receipt is a verifiable record of what was done and of what your rules decided. It does not show who the agent or the buyer is, and it is not a qualified electronic signature or timestamp, so on its own it is not ready-made evidence for a bank or a court.
* **A clear view of agent activity.** See which agents visited and what they tried to do. Mark an agent as blocked, to watch, or allowed again; your rules apply that choice at checkout.
* **A check of what agents actually see.** The Agent readiness view compares what your store advertises with what it actually answers, and says what could not be checked and why.

Agents that support the Model Context Protocol (MCP), for example Claude or ChatGPT, can search your products, browse your categories, read product details (including the variations of variable products) and build a cart. The shopper then continues in your own WooCommerce checkout, where your payment methods take the payment. If you turn on the optional "Agent orders" setting, Trusteed can also create orders in your store for agents (see the FAQ).

The plugin is compatible with WooCommerce High-Performance Order Storage (HPOS) and the Cart/Checkout Blocks.

For more information, visit [trusteed.xyz](https://trusteed.xyz).

== Installation ==

1. In your WordPress admin go to Plugins > Add New, search for "Trusteed for WooCommerce" and click Install Now. Alternatively, download the `.zip` and upload it in Plugins > Add New > Upload Plugin (or upload the unzipped `trusteed-for-woocommerce` folder to `/wp-content/plugins/`)
2. Activate the plugin through the 'Plugins' menu in WordPress
3. Open the "Trusteed" menu. Until the store is connected, the panel shows a link, "WooCommerce > Trusteed", to the connection page
4. On the "Connect your store to Trusteed" screen, enter your Trusteed email and a password. If you do not have an account, one is created automatically (a new password needs at least 10 characters with upper- and lowercase letters, a number and a symbol; accounts that sign in with Google have no password and cannot use this form)
5. Click "Connect my store". The green "Connected" badge and your store's MCP endpoint appear. Your store must be reachable over HTTPS and permalinks must not be set to Plain
6. Your catalog is not sent at the moment you connect: it is sent in the background after the plugin's next hourly check-in, and again whenever a product is created, edited, deleted or its stock changes. To send it right away, click "Sync catalog now". Background tasks rely on your site's scheduled tasks (Action Scheduler or WP-Cron) running

An API key is only needed to reconnect a store that already exists in Trusteed ("Connect with API key"); it cannot create a new store.

== Frequently Asked Questions ==

= Does this plugin process payments? =

No. Your own payment methods take the payment, into your own accounts. The plugin and Trusteed never handle card numbers.

= What data is sent to Trusteed? =

Your public product catalog, the data needed to check your rules at every checkout, and the id, number, total, currency and dates of every order marked Completed. The plugin does not send customers' names, email addresses, phone numbers or street addresses. The full list, request by request, is under "External services" below. All communication uses HTTPS.

= What happens at checkout? =

At every checkout the plugin asks Trusteed to check your rules and waits at most 5 seconds. Your shop pages do not wait for Trusteed. Catalog changes are sent in the background.

= Is the plugin translated? =

Spanish (es_ES) is bundled with the plugin. The translations will be uploaded to translate.wordpress.org after the plugin is approved, so that other languages can be added there.

= Which orders does the plugin not check? =

Rules are checked when an order is placed at your checkout. Paying that order later without changes is normally not checked again; if its address, payment method, items or amount changed, it is checked before payment. Orders you create by hand, orders created with WooCommerce REST API keys and orders placed before this version are normally not checked. For orders created through Trusteed or WooCommerce's own agent checkout (UCP), the payment method the buyer chooses afterwards is not checked. Payment extensions that charge an existing order through their own process may skip this check. If Trusteed does not answer when a changed order is paid, only the store-wide rules the plugin can apply locally are checked.

= What happens if Trusteed cannot be reached? =

If Trusteed does not answer, the plugin applies a limited set of your store-wide rules locally (for example a maximum order amount or blocked countries), using a signed copy of your rules downloaded in the last few minutes, if one is available. What happens to an agent's checkout then depends on the setting "If Trusteed does not answer" (WooCommerce > Trusteed, Checkout protection): "Block (recommended)" does not let through an agent that cannot be checked; "Allow and record" usually lets the checkout through and records the missed check, and an agent whose identity cannot be verified is still stopped. An outage does not by itself hold a shopper's checkout; only a store-wide rule you set for everyone, that the plugin can apply locally, can. A change to this setting takes effect after you deactivate and activate the plugin.

= What are "Agent orders"? =

An optional setting, off by default (WooCommerce > Trusteed, Checkout protection). When on, your store opens three protected connections (`/wp-json/trusteed/v1/quote`, `/orders` and `/orders/{id}/paid`) so Trusteed can request shipping rates and create orders in your store for AI agents. An order is only marked as paid once your own Stripe or PayPal account confirms the payment; otherwise it is put On hold for you to review. Payments that an agent settles itself through Trusteed (x402, ACP, PayPal) are in testing (no real money). When it is off, agents can still buy through your normal checkout.

= What are the "WebMCP checkout tools"? =

An optional setting, off by default. It adds tools to your checkout page for AI agents that browse your site. They never place the order or charge: the buyer confirms.

= Is this compatible with WooCommerce HPOS? =

Yes. Compatibility with High-Performance Order Storage and with the Cart/Checkout Blocks is declared by the plugin.

= What MCP tools does this enable? =

Once connected, agents can search your products, browse your categories, read product details and create a cart that continues in your WooCommerce checkout. The `/llms.txt` guide that the plugin serves on your store describes the steps for an agent to buy.

= Do I have to pay? =

No. The plugin is free.

= Which AI agents work with this? =

Agents that support the Model Context Protocol (MCP), for example Claude (Anthropic) or ChatGPT (OpenAI, with MCP support), or custom agents built with LangChain, CrewAI or the Vercel AI SDK.

= How often does the catalog sync? =

Products sync in the background when you create, edit or delete them, or when their stock changes. After each hourly check-in, if the last full sync is more than about 4.5 hours old, a full sync is queued. You can also trigger a full sync from the connection page with "Sync catalog now". Automatic syncs rely on your site's scheduled tasks running.

= Is my store data secure? =

All communication between your store and Trusteed uses HTTPS. Your API key and the secrets the plugin receives are stored encrypted in the WordPress database.

= Where do I see the plugin's logs? =

In WooCommerce > Status > Logs, source "trusteed". Keys, tokens, authorization headers, passwords and email addresses are masked, and debug lines are only written when WP_DEBUG is on.

= Can I use this with other WooCommerce extensions? =

The plugin reads product data through standard WooCommerce APIs and does not interfere with other plugins. Variations of variable products are sent with the catalog.

= Where can I get support? =

Email support@trusteed.xyz, use the [contact form](https://trusteed.xyz/en/contact), or open an issue on [our GitHub repository](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/issues).

= What happens if I deactivate the plugin? =

Deactivating stops the plugin from running, so no further catalog syncs or checkout checks are made from your site. It does **not** revoke your API key or disconnect the store on our side: click **Disconnect store** on the connection page before deactivating.

Disconnecting expires your API key, marks the store inactive so agents can no longer reach it, and deletes the plugin's stored credentials on your site. It does not erase the catalog data already synced: your store record and previously synced product rows are retained (products are marked unavailable rather than deleted) so that reconnecting restores the store without a full re-sync. To have that data erased, request deletion as described in our [Privacy Policy](https://trusteed.xyz/en/privacy).

Uninstalling the plugin first asks Trusteed to deactivate your store (if Trusteed cannot be reached, the uninstall goes on) and then removes every option row the plugin created from your WordPress database, including all stored secrets.

= Does it slow down my store? =

Your shop pages do not wait for Trusteed. The plugin makes one rules check per checkout (at most 5 seconds), sends catalog changes in the background, and checks in with Trusteed once an hour. It also answers `/llms.txt` and three `/.well-known/` addresses when nothing else on your site does.

== External services ==

This plugin is a connector for the **Trusteed** service and requires a Trusteed account to function. It communicates with the Trusteed API (default `https://api.trusteed.xyz`; local development aside, the address can be changed only to an HTTPS address on an official Trusteed host). Requests that act for your store carry your API key or a secret or signature that your installation holds; the connection forms send the credentials you enter; public documents (signing keys, discovery documents) are fetched without credentials. Below is every request the plugin makes, the data it sends, and when it is triggered. The plugin never processes payments and never sends customers' names, email addresses, phone numbers or street addresses. Each request your server makes, to Trusteed, Stripe or PayPal, comes from your server's IP address and, unless it sets its own User-Agent, carries WordPress's default one: `WordPress/<version>; <your site address>`. Requests from the admin panel come from your browser and its IP address.

* **Connection test** — `GET /api/v1/health`. Sends no store data. Triggered when you click "Test connection".
* **Connect with email and password** — `POST /api/v1/plugin/onboard`. Sends the email and password you enter, your store address, the WooCommerce version and the store name (your site title), to create or link your Trusteed account. Triggered only when you submit the form. Credentials are exchanged for an API key; the plugin stores the credentials it receives back, encrypted. When you reconnect a store that already exists, Trusteed asks you to prove you control the domain: the plugin publishes a one-time token at `/.well-known/amcp-verify.txt` for up to 10 minutes and calls `POST /api/v1/plugin/onboard/verify-challenge` with your store address and that token.
* **Connect with API key** — `POST /api/v1/plugin/register`. Sends your API key, store address, platform and WooCommerce version. Triggered only when you submit that form.
* **Catalog sync** — `POST /api/v1/plugin/catalog/sync`. For each published product it sends: product id, name, SKU, price, sale/compare-at price, currency, stock status and quantity, permalink, description and short description (tags stripped), categories, images (URL and alt text), tags and product type; for variable products, up to 100 variations with id, title, price, SKU, stock status and quantity, whether it can be purchased, and its attributes. Product reviews and ratings are not sent. Triggered when a product is created, edited or has its stock changed (in the background), when you click "Sync catalog now", and by the full sync that is queued after an hourly check-in when the last full sync is more than about 4.5 hours old.
* **Catalog removal** — `POST /api/v1/plugin/catalog/delete`. Sends the product id. Triggered when a product is deleted or trashed.
* **Hourly check-in** — `POST /api/v1/plugin/heartbeat`. Sends your tax display settings (whether tax is calculated, whether prices include tax and how the shop displays them) and, for the published Terms, Privacy and Returns pages only, their address, title and last-modified date. The Returns page is the one you choose in the plugin settings or, if none, the WooCommerce "Refund and returns" page. Triggered once an hour by WP-Cron while the store is connected.
* **Capabilities report** — `POST /api/v1/enforcement/capabilities`. Sends your installation and merchant identifiers, the plugin version, the list of cart signals the plugin provides and whether "Agent orders" is on, whether the WebMCP bridge plugin's "Catalog and score for browser agents" setting is on (off by default) and the current UTC time, signed with your installation's secret. Triggered when the plugin or its settings change, when that checkbox changes state in the WebMCP bridge settings, and once a day.
* **Rule check** — `POST /v1/rules/evaluate`. Sends, at every checkout (classic and Blocks), WooCommerce's own agent checkout (UCP), when Trusteed creates an order, and when a changed order is paid, including ordinary customers' checkouts with no AI agent involved, the data needed to apply your rules: cart total in cents, currency, number of items, coupon codes, each line's product id, quantity and unit price, the slugs of the products' categories and tags, billing and shipping country, the payment method id, signals such as whether the cart has digital goods, a subscription, a gift card or a stored-value item, the lowest stock level, whether the delivery address looks like a PO box or freight forwarder (the address itself is not sent), a few other numeric or yes/no cart signals (for example, whether a price changed between adding to the cart and checkout), whether it looks like a business purchase, your merchant and installation identifiers, the time, and, when an AI agent is involved, its identifier, whether its token verified, how long its signing key has been known, its identity level and whether the purchase came through a program. Signed with your installation's secret.
* **Single-use agent token** — `POST /v1/agent-events/nonce-consume`. Sends your merchant and installation identifiers, the agent identifier and a single-use nonce with its expiry. Triggered when an AI agent presents a token at checkout.
* **Agent order events** — `POST /v1/agent-events`. Sends, for orders placed by an AI agent through Trusteed, your merchant and installation identifiers, the agent identifier and the order id, with the total and currency when the order is placed and the refund id when it is refunded. It also sends the agent identifier and a reason code when the checks for an agent's checkout could not run. Triggered by order placement, refund and cancellation, and by such a failure. Signed with your installation's secret.
* **Order completed** — `POST /api/v1/ucp/webhooks/woocommerce/orders`. Sends, for every order whose status becomes Completed (not only orders from agents), the order id and number, currency, total, creation and completion dates and, for agent orders, the Trusteed references stored on the order. No customer data. Signed with the webhook secret Trusteed issued to your store.
* **Rule copy and keys** — `GET /v1/rules/snapshot/{merchantId}` and `GET /.well-known/jwks.json`. Downloads your signed rules and the public keys that verify them. The rules request sends your merchant identifier and, in headers, your installation identifier and a signature made with your installation's secret (never the secret); the keys request sends nothing else about your store. Triggered when needed to check an agent token or to apply your rules during an outage; cached for up to 5 minutes (rules) and 1 hour (keys).
* **Browser-agent signature** — `POST /v1/embed/agentic-tools/verify-agent-signature`. Triggered only when a request to your store carries the three signature headers of an AI agent that browses your site and the setting "Browser agents with a signature" is not Off. Sends your merchant identifier, the request method, the address (your store's address; the page path only when the signature covers it and it is an ordinary page path, never an order, an account page, an email address or a key; the query string only when the signature covers it and every parameter is one of a fixed list of WooCommerce and campaign parameters: wc-ajax, _locale, add-to-cart, quantity, product_id, variation_id, orderby, paged and utm_*, with short alphanumeric values), and only these request headers: Signature, Signature-Input, Signature-Agent, and Content-Type or Content-Length when the signature covers them (plus your store's own host name). If the signature covers any other header or component, or the address does not meet those conditions, nothing is sent and the visit is treated as an ordinary visitor. Never cookies or authorization headers. Authenticated with a secret your installation holds.
* **Admin panel** — `POST /v1/embed/wp/issue-token`. Sends your merchant identifier, the WordPress user id of the administrator and the fact that they can manage WooCommerce, to obtain a short-lived token. Triggered when you open the Trusteed panel. The panel then calls the Trusteed API from your browser, with that token, only while you use it. Its calls are, by group:
  * *Trust Center* — `/v1/embed/trust/` (overview, signing keys and their activation, audit log, receipts list, filters, detail and download).
  * *Sales, agents and approvals* — `/v1/embed/merchant/stats`, `/v1/embed/merchant/orders` (and the sales summary, sales by agent and order detail), `/v1/embed/merchant/agents` (including guest agents and the block, watch or allow choice you make), `/v1/embed/merchant/hitl/` and `/v1/embed/merchant/buyer-approvals` (what is waiting for your approval and your approve or reject decision).
  * *Rules and settings* — `/v1/embed/merchant/rules`, `/v1/embed/merchant/config`, `/v1/embed/merchant/checkout/config` (and the guest checkout, WebMCP, MCP tools, shops, trust ladder, trust score evidence and certification views), `/v1/embed/merchant/readiness/` (suggested rules and their impact), `/v1/embed/merchant/nlweb/` (status and re-index request) and `/v1/embed/merchant/agency-links`. They send the settings and choices you save. `/v1/embed/merchant/taxonomy/search` sends the text you type to look up product categories, and `GET /v1/public/rule-params-meta` asks for the options each rule offers, sending only the platform name.
  * *Agent readiness* — `/v1/embed/agent-readiness/` (overview, and the "Re-check" button, which asks Trusteed to run its checks of your store again). No data beyond the request itself.
  * *Payment methods* — `/v1/embed/merchant/payment-methods/` (catalog, enable, disable, disconnect and connect). If you connect a method by hand, the credentials you type into the connection form (for example a PayPal client id and secret) are sent from your browser to Trusteed. This is separate from the optional sync below, which is sent from your server.
  * Links in the panel to trusteed.xyz pages (documentation, status) are ordinary links: nothing is sent until you click them.
* **Support report (only if you send it).** The "?" button in the plugin's admin panel opens a form. Only when you write a message and press send, the panel sends it with `POST /v1/embed/support/report` to Trusteed (`https://api.trusteed.xyz`), together with: the platform (`wp`), the full address of the admin page you were on (up to 500 characters, including any query and anchor), and up to the last 10 error messages (script errors with file and line, and unhandled promise rejections) that the browser raised on that admin page since it loaded. As with every panel call, the request carries the panel token, which identifies your store and administrator account to Trusteed. Nothing is sent unless you submit the form. Terms: [https://trusteed.xyz/en/terms](https://trusteed.xyz/en/terms) · Privacy: [https://trusteed.xyz/en/privacy](https://trusteed.xyz/en/privacy)
* **Discovery documents** — `GET {API}/.well-known/ucp?store={slug}`, `GET {API}/.well-known/ucp-capabilities.json?store={slug}` and `GET {API}/{slug}/.well-known/agent-card.json`. Sends your store's slug in the address and nothing about the visitor. Triggered, only while your store is connected, when someone asks your store for `/.well-known/ucp`, `/.well-known/ucp-capabilities.json` or `/.well-known/agent-card.json` and nothing else on your site answers; the copy is cached for 5 minutes.
* **Your Stripe or PayPal account (optional, off by default)** — `POST /v1/embed/merchant/payment-methods/stripe/connect`, `POST /v1/embed/merchant/payment-methods/paypal/connect` and `POST /v1/embed/merchant/payment-methods/paypal/disconnect`. Triggered only after you choose "Use my WooCommerce Stripe account" or "Use my WooCommerce PayPal account" in Payment methods. Sends, from your server and never through the browser (a method you connect by hand in the panel is described under "Admin panel"), the Stripe key set in the WooCommerce Stripe plugin or the PayPal client id and secret set in WooCommerce PayPal Payments (for PayPal, also the mode; Stripe's mode is part of the key's prefix). It carries the panel token, which identifies your store and WordPress user id. They are sent from your server to Trusteed when you turn the option on and again whenever those credentials change. Disconnecting PayPal there disconnects it in Trusteed. We recommend a restricted key (rk_…) with only “PaymentIntents: Write”. Trusteed only accepts restricted keys; to stop sharing it, use the deactivate button in the panel and revoke it in Stripe.
* **Payment confirmation (only if "Agent orders" is on)** — your store calls Stripe (`https://api.stripe.com/v1/payment_intents/{id}`) or PayPal (`https://api-m.paypal.com`, or `https://api-m.sandbox.paypal.com` in sandbox mode) with your own credentials, to check that a payment was received before an order is marked as paid. Sends the payment reference and your credentials, to Stripe or PayPal only. Stripe: [terms](https://stripe.com/legal/ssa) and [privacy](https://stripe.com/privacy). PayPal: [terms](https://www.paypal.com/legalhub/paypal/useragreement-full) and [privacy](https://www.paypal.com/webapps/mpp/ua/privacy-full).
* **Disconnect and uninstall** — `POST /api/v1/plugin/disconnect` and `POST /api/v1/plugin/disconnect/confirm`. Sends nothing beyond your API key and, in the second call, a one-time confirmation token. Triggered when you click "Disconnect store" and when you uninstall the plugin.

Routes that Trusteed can call on your store: `/wp-json/trusteed/v1/cart` (to build a cart); and, only if you turn on "Agent orders", the three endpoints named in the FAQ. If you turn on "WebMCP checkout tools", the plugin also adds `/wp-json/trusteed/v1/webmcp/checkout`, which the checkout tools script uses from the shopper's browser.

All requests use HTTPS.

Service provider: Trusteed — [https://trusteed.xyz](https://trusteed.xyz)
Terms of Use: [https://trusteed.xyz/en/terms](https://trusteed.xyz/en/terms)
Privacy Policy: [https://trusteed.xyz/en/privacy](https://trusteed.xyz/en/privacy)

== Source code ==

The admin panel (`assets/admin-spa/`) and the checkout tools script (`assets/js/checkout-tools.iife.js`) are compiled and minified. The readable source of the admin panel (React/TypeScript) and of the checkout tools is published in the `sources/` folder of the public repository: https://github.com/Trusteedxyz/agentic-commerce-woocommerce/tree/v2.5.24/sources

To rebuild both files and check them against the expected SHA-256 hashes, install Node.js 22, run `corepack enable`, and from the `sources/` folder run:

`sh scripts/verify-build.sh`

To only build, without the check:

`sh scripts/build.sh`

== Changelog ==

Full history of every version: https://github.com/Trusteedxyz/agentic-commerce-woocommerce/blob/main/CHANGELOG.md

= 2.5.24 =
* Added: A purchase that already exists is checked again before payment if its address, payment method, items or amount changed since your rules approved it (order-pay page and `/checkout/{id}`). Paying again without changes is normally not checked again.
* Added: Orders created by Trusteed and by the native WooCommerce agent checkout (UCP) are approved without the payment method; if anything else changes, they are checked before payment.
* Added: An agent that arrives with the agent address in an add-to-cart link is recognised even when your store redirects to the cart.
* Changed: A visit now counts as an AI agent's for a limited time after the last agent signal, not for the whole visit. If you have rules only for agents, review them. For anything that must never be sold, apply the rule to human buyers too.
* Changed: The messages a rejected buyer sees are shorter and no longer say the order was checked as an agent's.
* Changed: The native WooCommerce agent checkout (UCP) tells Trusteed the purchase came through a program.
* Changed: The browser-agent signature check sends less: the page path and query string only under the conditions described in "External services"; `Content-Digest` is no longer sent.
* Changed: The admin panel counters of purchases (Home and My Rules) now say that purchases "needed approval". Tested up to WooCommerce 11.4.
* Fixed: Creating an order from Trusteed now always checks that the order returned by the store is the requested one.
* Fixed: The "incomplete integration" notice is removed on reconnect, cannot be dismissed on Trusteed screens and is deleted on uninstall; the plugin's own order records cannot be edited or erased with WooCommerce REST API keys; an agent's order is no longer re-labelled as a person's.
* Fixed: A purchase approved without the payment method keeps that scope if it is approved again after a change.

= 2.5.23 =
* Fixed: The checkout tools for browser agents (get_checkout, update_checkout and complete_checkout, only active when "WebMCP checkout tools" is On) were not appearing in the list of tools of the checkout page. They now register with the signature of the WebMCP polyfill, carry their output schema, and wait up to 5 seconds for the WebMCP host to appear. If no host appears, one line is written to the browser console (it contains no store or buyer data).
* Changed: The /llms.txt the plugin serves on your store is now the same text the PrestaShop module serves: a separate Credentials line (24-hour guest credential, or an OAuth 2.1 client-credentials token registered in advance, with a link to how to get one), a link to the purchase skill in the "Buy as an agent" section, and, when WebMCP tools are on for the store ("WebMCP checkout tools" On, or the WebMCP bridge plugin active and configured with a store slug), a "Browser agents (WebMCP)" section. With WebMCP on, the closing paragraph says that placing an order by hand carries no verifiable agent identity and no agent TrustReceipt.

= 2.5.22 =
* Added: The connection form now says, right above the "Connect my store" button, what is sent to Trusteed (your email and password, store URL and name, and WooCommerce version, to create or link your account) and links the Terms of Service and the Privacy Policy. The password is sent over HTTPS to sign in and is not stored in WordPress.
* Added: The plugin adds a suggested text to WordPress's privacy guide (Settings > Privacy) describing what the store sends to Trusteed once connected. It also covers the technical data of the installation, the last-modified date of the legal pages, the agent reference on completed orders and notices, the WordPress user ID of the panel, and the signature check for browser agents.
* Added: Stripe sync can now be switched off from the plugin: a new DELETE on the `trusteed/v1/stripe-sync` route (same permissions as before) removes the opt-in, and after that a change in the Stripe settings no longer sends the key again. As with PayPal, it does not call Trusteed; revoke the key in Stripe to stop it for good.
* Removed: Removed the plan-notification REST route; nothing in the plugin used it.
* Changed: Stripe sync now accepts only restricted keys (`rk_`). A full secret key (`sk_`) is no longer read or sent; the status then reports `rejected_reason: secret_key_not_allowed` and `available: false`, never the key. If you used an `sk_` key, create a restricted key with only "PaymentIntents: Write" and set it in the WooCommerce Stripe plugin. The key is still read, only on your server, to confirm payments when "Agent orders" is on: that check accepts `sk_` and `rk_` keys and the key is never sent to Trusteed.
* Changed: Requires WordPress 6.6 or newer (the admin panel will use the React libraries that WordPress itself provides) and declares WooCommerce as a required plugin (`Requires Plugins`). The panel script now lists `react`, `react-dom`, `react-jsx-runtime` and `wp-i18n` as dependencies.
* Changed: Preparation for the WordPress.org directory: `wp_parse_url()` replaces `parse_url()`, globals in `uninstall.php` and the panel view are prefixed, "Tested up to" lives only in `readme.txt`, and the zip no longer includes `PRIVACY_POLICY.md` (its content is in `readme.txt`) and has the folder name `trusteed-for-woocommerce`.
* Changed: The plugin keeps loading its bundled translations (`load_plugin_textdomain()`) until translate.wordpress.org has them; the translations will be uploaded to translate.wordpress.org once the plugin is approved. The Spanish (es_ES) translation now covers every string of the plugin's own screens and notices.
* Changed: `readme.txt` "External services": now also declares the support report (the "?" button, sent only when you submit the form) and, grouped by purpose, the calls the admin panel makes from your browser to the Trusteed API, including the credentials you type when you connect a payment method by hand in the panel.
* Changed: `readme.txt`: contributor `trusteedxyz`, installation from Plugins > Add New first, an "External services" sentence about restricted Stripe keys, and a "Source code" section that links the readable source and the build instructions.
* Changed: The signed capabilities report to Trusteed now also says whether the «Catalog and score for browser agents» setting of the separate WebMCP bridge plugin is on (`networkToolsEnabled`; true only if that plugin is active and its setting is on, off by default) and carries the current UTC time (`sentAt`) inside the signed body. It is sent right away when you save the bridge settings and that state changes (it never breaks saving; if the API is slow, saving can take up to ~5 s longer; if sending fails it is retried on the first request after an hour-long wait), and, as before, once a day. If your store server's clock is off by more than 10 minutes, Trusteed does not turn that setting on until the time is corrected; turning it off always applies. The plugin does not change that setting.
* Fixed: In the request that checks your rules, empty cart attributes would have been sent as `[]` where Trusteed expects `{}`. They are now sent as `{}`. This only matters when the cart attributes are empty.

= 2.5.21 =
* Changed: Trusteed panel: clearer wording and less jargon in the screens and in the descriptions of your rules. Where the panel talks about receipts, it now says that a receipt is issued when the purchase goes through the Trusteed checkout with protection turned on, and that payments an agent settles itself through Trusteed (x402 and ACP) are in testing, with no real money.
* Changed: Minimum PHP version is now 8.1 (it was 7.4). Stores running PHP 7.4 or 8.0 can stay on version 2.5.20 without any problem; to update to 2.5.21, ask your hosting provider to move the site to PHP 8.1 or newer.
* Fixed: Orders created through the native UCP checkout of WooCommerce (WooCommerce 11.4 and newer) now go through your rules. Before, that checkout could create an order without your rules being checked. The order is evaluated as an agent's order: if your rules block it, it stays as a draft and cannot be paid; if a rule needs your approval, it stays as a draft and cannot be paid. Approval rules do not apply yet to agents that do not identify themselves. It only matters if your store receives purchases through WooCommerce's own UCP checkout (WooCommerce 11.4 or newer); on other stores nothing changes.
* Privacy: the privacy policy is rewritten and the "External services" section of this readme now lists every request the plugin makes. Earlier versions shipped an older policy that only described the catalog data and said that order data was never sent; the plugin itself already sent what is listed here. At every checkout, including ordinary customers' checkouts with no AI agent involved, the plugin asks Trusteed to check your rules and sends: cart total, currency, number of lines, coupon codes, each line's product id, quantity and unit price, the product categories, billing and shipping country, the id of the payment method chosen, a few yes/no signals about the cart and address (for example whether a shipping address looks like a PO box or a mail forwarder) and the identifier of the AI agent, if one is acting. The street address itself is not sent. For every order marked Completed, agent or not, it sends the order id, number, currency, total and dates, with no customer data. For orders placed by an agent only: the agent identifier, the order, and the total when the order is created, refunded or cancelled. Customers' names, email addresses, phone numbers and postal addresses are not sent. Only if you turn the option on (off by default), your Stripe API key or PayPal credentials are sent to Trusteed. See PRIVACY_POLICY.md for the full list.

= 2.5.20 =
* Changed: The checkout tools script bundled with the plugin (the WebMCP checkout tools, only active when "WebMCP checkout tools" is not Off) now registers get_checkout, update_checkout and complete_checkout in window.toolManager when the browser exposes it, and in modelContext otherwise. Nothing changes if "WebMCP checkout tools" is set to Off.
* Changed: The three checkout tools now declare an output schema (a generic JSON object) alongside the input schema they already had. The tool names, descriptions, input schemas and behaviour are the same.
* Changed: The /llms.txt the plugin serves on your store now describes the steps for an agent to buy as a guest and how the buyer approves: the list of steps no longer includes quote_checkout; get_shipping_rates is called with the buyer's delivery address; preview_checkout returns the order total and says whether it is final (total_is_final, tax_status), and the agent must not call a total final when total_is_final is false; payment_options are put to the buyer, who chooses (the agent never asks for card numbers or wallet keys); if preview_checkout returns approval_url the agent gives that link to the buyer, who sees the items, the total and the payment option and approves, then the agent calls await_checkout_approval (if listed) and complete_checkout; if the store needs a further confirmation, complete_checkout says so in next_action. It also says the spending limit (payment mandate) limits what the agent may spend and does not show that the buyer agreed, and that a preview is a quote, not an order.
* Changed: Wording of the guest-purchase line in /llms.txt: "Where guest purchases are not accepted" replaces "Where it does not", and "the buyer's spending limit (payment mandate)" replaces "the buyer budget (payment mandate)".

= 2.5.19 =
* Added: Your store's own domain now serves the discovery documents Trusteed generates for it, so AI agents can find them there: /.well-known/ucp, /.well-known/ucp-capabilities.json and /.well-known/agent-card.json. Copies are cached for 5 minutes and only answered when nothing else on your site serves that address. Your web server must pass /.well-known/ requests to WordPress.
* Changed: The store now re-sends its catalog on its own: after the hourly check-in, if the last successful full sync is more than about 4.5 hours old, a full sync is queued in the background (Action Scheduler, or WP-Cron if it is not available). It sends one page of 100 products per background task, split into smaller requests when the page is too large for the server, stops at the first batch that fails and resumes from there. It relies on your site's scheduled tasks running. Uninstalling removes the queued task.
* Changed: Returns page: if you have not picked one in the Trusteed settings (or it is not published), the plugin now uses the WooCommerce "Refund and returns" page set in WooCommerce > Settings > Advanced, if published.
* Changed: /llms.txt on your store now tells AI agents which address to use to search, which one to buy, in what order, and that a guest purchase may need the buyer's budget.
* Changed: Two labels in the panel now say that those agent actions read the Trusteed site, not your store: "Look up the Trusteed site map" and "Read a Trusteed page".
* Changed: The plugin is free of charge. The plan row and upgrade banner in the settings page, and the expired subscription notice, are gone.
* Fixed: A product with no price, no name, no valid link, a custom stock status or more data than one request can carry is now left out of the sync and counted, and an image, category or variation the server would reject is left out of its product, instead of making the whole batch of 100 fail.
* Fixed: If the hourly check-in is rejected by the server (an error answer, 4xx or 5xx), it now counts as a failure and is written to the logs.
* Fixed: Browser AI agents that read the checkout tools natively now receive the description of the fields each tool expects.

= 2.5.18 =
* Added: new "Agencies with access" tab in the panel Settings: you see which agencies can view your store's data, when each one last accessed it and its access log. You can confirm a pending access or withdraw it whenever you want.
* Added: a view of the purchases agents made in the last 30 days, by agent and by channel. It appears when Trusteed has the data.
* Added: a selector for the trust step of your rules for agents, and the option to block or allow a specific agent.
* Changed: rule amounts are shown in the store currency instead of cents, and the "required field" warning appears only when the field is missing.
* Changed: when a figure cannot be measured, the panel says "not measured" instead of showing 0.
* Changed: clearer wording of agent actions in receipts and in the trust-step and agents screens.

= 2.5.17 =
* Changed: the "No digital goods for agents" rule can now fire. The plugin sends Trusteed which cart items are virtual or downloadable (or gift cards), a signal it never sent before, so the rule you pick in "My rules" blocks agent purchases of those products.

= 2.5.16 =
* Changed: branding cleanup. The admin notice, the Composer metadata and the User-Agent header now use the Trusteed name.

= 2.5.15 =
* Changed: when an AI browser agent signs its visits to your store but not the final order request, the order now keeps the agent attribution. The verified result is remembered only on your server, inside the shopper's WooCommerce session, for 30 minutes and for that same cart; it never travels in a cookie or form field. A later forged signature removes it. The order record says whether the signature was checked on the order request itself or earlier in the session.

= 2.5.14 =
* Security: the values the plugin reads from a link, form or cookie are now unslashed and sanitized or verified before use. The public multi-product purchase link only accepts whole-number product ids and quantities (up to 999 per line) and ignores anything else. The agent identity values on the checkout address and form are sanitized before they are checked, and the password field of the connect form is read untouched, only after the nonce and permission checks. The returns page selector output is now escaped.
* Changed: the plugin now writes its diagnostics to the WooCommerce logs (WooCommerce > Status > Logs, source "trusteed") instead of the server's PHP error log. Messages are cleaned before they are written: keys, tokens, authorization headers, passwords, e-mail addresses and web-address credentials are masked, and long messages are shortened. Debug messages are only written when WP_DEBUG is on.
* Changed: two labels in the "My rules" panel now explain what the buyer's passkey is ("device sign-in").
* Added: a new "Agent orders" setting (WooCommerce > Trusteed). It is off by default. When you turn it on, your store opens three protected connections so Trusteed can request shipping rates and create orders for AI agents. Turn it on if you want to receive orders placed by AI agents. When off, agents can still buy through your normal checkout.

= 2.5.13 =
* Added: when an AI assistant buys in your store through Trusteed, the order now gets a private note (only you and your team see it) with context: that an assistant made the purchase on the customer's behalf and when the approval was recorded, in your store's time. The note contains no personal data and does not change how the order is handled.

= 2.5.12 =
* Fixed: the Trusteed panel in your WordPress admin now talks to the Trusteed server your plugin is configured for (for example a staging server) instead of always contacting the production server. The address is only accepted if it is one of the official Trusteed hosts; anything else falls back to the default.
* Fixed: the "Sync catalog now" button in the settings page now sends your products to Trusteed. Before, it only refreshed the connection and reported success while no product was sent. It now says how many products were synced, and if a request fails it says so instead of reporting success.
* Fixed: when you connect with your email and password, your store now keeps its own name in Trusteed instead of being named after its web address.
* Fixed: the "MCP Endpoint" field no longer shows empty after connecting. If the address that was saved is incomplete, the plugin completes it from your store's connection.
* Fixed: the admin menu no longer shows two "Trusteed" entries. The connection page stays reachable from "Connect your store".

== Upgrade Notice ==

= 2.5.24 =
Security fix for stores with Agent orders on and WooCommerce's older order storage: an agent's order could be linked to a different existing order. Update, or turn off Agent orders. See the security advisory on GitHub.
