# Changelog

All notable changes to Trusteed Agentic Commerce for WooCommerce are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Dates are the release date where a GitHub release exists; otherwise the date the version first appears in the public repository history.

## [2.5.24] - 2026-12-24

### Added

- A purchase that already exists is now checked again before payment if its address, payment method, items or amount changed since your rules approved it. This covers paying from the order-pay page and through `/checkout/{id}`. Paying it again without changes is normally not checked again.
- Orders created by Trusteed and by the native WooCommerce agent checkout (UCP) are approved without the payment method, so the buyer can choose how to pay; if anything else changes, they are checked before payment.
- An agent that arrives with the agent address in an add-to-cart link is now recognised even when your store redirects to the cart after adding.

### Changed

- A visit now counts as an AI agent's for a limited time after the last agent signal, not for the whole visit. If you have rules only for agents, review them. For anything that must never be sold, apply the rule to human buyers too.
- The messages a rejected buyer sees are shorter and no longer say the order was checked as an agent's: "Your order did not pass the store's checks right now. If you are shopping yourself, please try again in a little while. If it keeps happening, contact the store." (Spanish updated too.)
- The native WooCommerce agent checkout (UCP) now tells Trusteed that the purchase came through a program. Other checkouts do not send this field.
- Browser-agent signature check: the address sent is limited. The page path is sent only when the signature covers it and it is an ordinary page (never an order, account page, email or key); the query string only when every parameter is one of a fixed list (wc-ajax, _locale, add-to-cart, quantity, product_id, variation_id, orderby, paged, utm_*). `Content-Digest` is no longer sent. Updated in the "External services" section of readme.txt.
- Admin panel: the counters of purchases (Home and My Rules) now say that purchases "needed approval".
- Tested up to WooCommerce 11.4 and WordPress 7.2.

### Fixed

- Security (moderate): with "Agent orders" on and WooCommerce's older order storage, an order created for an agent's purchase could be answered with a different existing order. See the security advisory on GitHub for who is affected and how to review past purchases.
- Creating an order from Trusteed now always checks that the order returned by the store is the requested one.
- The "incomplete integration" notice is removed when you reconnect, can no longer be dismissed on Trusteed screens, and a dismissed notice is deleted when the plugin is uninstalled.
- The plugin's own order records cannot be edited or erased with WooCommerce REST API keys.
- An agent's order is no longer re-labelled as a person's when it is paid from a clean session.
- A purchase approved without the payment method keeps that scope if it is changed and approved again, so a later change of payment method does not reject something already approved.

## [2.5.23] - 2026-12-19

### Fixed

- The checkout tools for browser agents (get_checkout, update_checkout and complete_checkout, only active when "WebMCP checkout tools" is On) were not appearing in the list of tools of the checkout page. They now register with the signature of the WebMCP polyfill, carry their output schema, and wait up to 5 seconds for the WebMCP host to appear. If no host appears, one line is written to the browser console (it contains no store or buyer data).

### Changed

- The /llms.txt the plugin serves on your store is now the same text the PrestaShop module serves: a separate Credentials line (24-hour guest credential, or an OAuth 2.1 client-credentials token registered in advance, with a link to how to get one), a link to the purchase skill in the "Buy as an agent" section, and, when WebMCP tools are on for the store ("WebMCP checkout tools" On, or the WebMCP bridge plugin active and configured with a store slug), a "Browser agents (WebMCP)" section. With WebMCP on, the closing paragraph says that placing an order by hand carries no verifiable agent identity and no agent TrustReceipt.
- The readable source of the checkout tools (`sources/`) and the expected hashes in `sources/BUILD.md` and `sources/scripts/verify-build.sh` match the new script.

## [2.5.22] - 2026-12-19

### Added

- The connection form now says, right above the "Connect my store" button, what is sent to Trusteed (your email and password, store URL and name, and WooCommerce version, to create or link your account) and links the Terms of Service and the Privacy Policy. The password is sent over HTTPS to sign in and is not stored in WordPress.
- The plugin adds a suggested text to WordPress's privacy guide (Settings > Privacy) describing what the store sends to Trusteed once connected. It also covers the technical data of the installation, the last-modified date of the legal pages, the agent reference on completed orders and notices, the WordPress user ID of the panel, and the signature check for browser agents.
- Stripe sync can now be switched off from the plugin: a new DELETE on the `trusteed/v1/stripe-sync` route (same permissions as before) removes the opt-in, and after that a change in the Stripe settings no longer sends the key again. As with PayPal, it does not call Trusteed; revoke the key in Stripe to stop it for good.

### Removed

- Removed the plan-notification REST route (`/billing-webhook`); nothing in the plugin used it.

### Changed

- Stripe sync now accepts only restricted keys (`rk_`). A full secret key (`sk_`) is no longer read or sent; the status then reports `rejected_reason: secret_key_not_allowed` and `available: false`, never the key. If you used an `sk_` key, create a restricted key with only "PaymentIntents: Write" and set it in the WooCommerce Stripe plugin. The key is still read, only on your server, to confirm payments when "Agent orders" is on: that check accepts `sk_` and `rk_` keys and the key is never sent to Trusteed.
- Requires WordPress 6.6 or newer (the admin panel will use the React libraries that WordPress itself provides) and declares WooCommerce as a required plugin (`Requires Plugins`). The panel script now lists `react`, `react-dom`, `react-jsx-runtime` and `wp-i18n` as dependencies.
- Preparation for the WordPress.org directory: `wp_parse_url()` replaces `parse_url()`, globals in `uninstall.php` and the panel view are prefixed, "Tested up to" lives only in `readme.txt`, and the zip no longer includes `PRIVACY_POLICY.md` (its content is in `readme.txt`) and has the folder name `trusteed-for-woocommerce`.
- The plugin keeps loading its bundled translations (`load_plugin_textdomain()`) until translate.wordpress.org has them; the translations will be uploaded to translate.wordpress.org once the plugin is approved. The Spanish (es_ES) translation now covers every string of the plugin's own screens and notices.
- `readme.txt` "External services": now also declares the support report (the "?" button, sent only when you submit the form) and, grouped by purpose, the calls the admin panel makes from your browser to the Trusteed API, including the credentials you type when you connect a payment method by hand in the panel.
- `readme.txt`: contributor `trusteedxyz`, installation from Plugins > Add New first, an "External services" sentence about restricted Stripe keys, and a "Source code" section that links the readable source and the build instructions.
- The signed capabilities report to Trusteed now also says whether the «Catalog and score for browser agents» setting of the separate WebMCP bridge plugin is on (`networkToolsEnabled`; true only if that plugin is active and its setting is on, off by default) and carries the current UTC time (`sentAt`) inside the signed body. It is sent right away when you save the bridge settings and that state changes (it never breaks saving; if the API is slow, saving can take up to ~5 s longer; if sending fails it is retried on the first request after an hour-long wait), and, as before, once a day. If your store server's clock is off by more than 10 minutes, Trusteed does not turn that setting on until the time is corrected; turning it off always applies. The plugin does not change that setting.

### Fixed

- In the request that checks your rules, empty cart attributes would have been sent as `[]` where Trusteed expects `{}`. They are now sent as `{}`. This only matters when the cart attributes are empty.

## [2.5.21] - 2026-12-18

### Changed

- Trusteed panel: clearer wording and less jargon in the screens and in the descriptions of your rules. Where the panel talks about receipts, it now says that a receipt is issued when the purchase goes through the Trusteed checkout with protection turned on. It also says that payments an agent settles itself through Trusteed (x402 and ACP) are in testing, with no real money.
- Minimum PHP version is now 8.1 (it was 7.4). Stores running PHP 7.4 or 8.0 can stay on version 2.5.20 without any problem; to update to 2.5.21, ask your hosting provider to move the site to PHP 8.1 or newer.

### Fixed

- Orders created through the native UCP checkout of WooCommerce (WooCommerce 11.4 and newer) now go through your rules. Before, that checkout could create an order without your rules being checked. The order is evaluated as an agent's order: if your rules block it, it stays as a draft and cannot be paid; if a rule needs your approval, it stays as a draft and cannot be paid. Approval rules do not apply yet to agents that do not identify themselves. It only matters if your store receives purchases through WooCommerce's own UCP checkout (WooCommerce 11.4 or newer); on other stores nothing changes.

### Privacy

- The privacy policy (PRIVACY_POLICY.md) is rewritten, and the "External services" section of readme.txt now lists every request the plugin makes. Earlier versions shipped an older policy that only described the catalog data and said that order data was never sent; the plugin itself already sent what is listed below. The points that matter for a store:
  - At every checkout (classic and Blocks), including checkouts by ordinary customers with no AI agent involved, the plugin asks Trusteed to check your rules and waits at most 5 seconds. For that it sends: cart total, currency, number of lines, coupon codes, for each line the product id, quantity and unit price, the product categories, the billing country and shipping country, the id of the payment method chosen, a few yes/no signals about the cart and address (for example whether a shipping address looks like a PO box or a mail forwarder), and the identifier of the AI agent, if one is acting. The street address itself is not sent.
  - For every order marked Completed, agent or not, it sends the order id, order number, currency, total and dates. No customer data.
  - For orders placed by an agent only: the agent identifier, the order, and the total when the order is created, refunded or cancelled.
  - The policy states that customers' names, email addresses, phone numbers and postal addresses are not sent, and that card numbers or payment tokens are not sent either.
  - Hourly it sends your tax settings and the address, title and date of your Terms, Privacy and Returns pages; daily, the plugin version and its settings. When you open the Trusteed panel it sends your WordPress user id.
  - Only if you turn it on (off by default): your Stripe API key, or the PayPal client id, secret and mode, are sent from your server to Trusteed.
  - Uninstalling asks Trusteed to deactivate your store and deletes the plugin's settings and secrets from your WordPress database; it does not delete the data Trusteed already holds. To have it erased, write to privacy@trusteed.xyz.

See PRIVACY_POLICY.md for the full list (catalog, connection details).

No database or settings changes: there is nothing to run after updating.

## [2.5.20] - 2026-12-18

### Changed

- The checkout tools script bundled with the plugin (the WebMCP checkout tools, only active when "WebMCP checkout tools" is not Off) now registers get_checkout, update_checkout and complete_checkout in `window.toolManager` when the browser exposes it, and in `modelContext` otherwise. Nothing changes if "WebMCP checkout tools" is set to Off.
- The three checkout tools now declare an output schema (a generic JSON object) alongside the input schema they already had. The tool names, descriptions, input schemas and behaviour are the same.
- The /llms.txt the plugin serves on your store now describes the steps for an agent to buy as a guest and how the buyer approves: the list of steps no longer includes quote_checkout; get_shipping_rates is called with the buyer's delivery address; preview_checkout returns the order total and says whether it is final (total_is_final, tax_status), and the agent must not call a total final when total_is_final is false; payment_options are put to the buyer, who chooses (the agent never asks for card numbers or wallet keys); if preview_checkout returns approval_url the agent gives that link to the buyer, who sees the items, the total and the payment option and approves, then the agent calls await_checkout_approval (if listed) and complete_checkout; if the store needs a further confirmation, complete_checkout says so in next_action. It also says the spending limit (payment mandate) limits what the agent may spend and does not show that the buyer agreed, and that a preview is a quote, not an order.
- Wording of the guest-purchase line in /llms.txt: "Where guest purchases are not accepted" replaces "Where it does not", and "the buyer's spending limit (payment mandate)" replaces "the buyer budget (payment mandate)".

No database or settings changes: there is nothing to run after updating.

## [2.5.19] - 2026-12-15

### Added

- Your store's own domain now serves the discovery documents Trusteed generates for it, so AI agents can find them there: /.well-known/ucp, /.well-known/ucp-capabilities.json and /.well-known/agent-card.json. Copies are cached for 5 minutes and only answered when nothing else on your site serves that address. Your web server must pass /.well-known/ requests to WordPress.

### Changed

- The store now re-sends its catalog on its own: after the hourly check-in, if the last successful full sync is more than about 4.5 hours old, a full sync is queued in the background (Action Scheduler, or WP-Cron if it is not available). It sends one page of 100 products per background task, split into smaller requests when the page is too large for the server, stops at the first batch that fails and resumes from there. It relies on your site's scheduled tasks running. Uninstalling removes the queued task.
- Returns page: if you have not picked one in the Trusteed settings (or it is not published), the plugin now uses the WooCommerce "Refund and returns" page set in WooCommerce > Settings > Advanced, if published.
- /llms.txt on your store now tells AI agents which address to use to search, which one to buy, in what order, and that a guest purchase may need the buyer's budget.
- Two labels in the panel now say that those agent actions read the Trusteed site, not your store: "Look up the Trusteed site map" and "Read a Trusteed page".
- The plugin is free of charge. The plan row and upgrade banner in the settings page, and the expired subscription notice, are gone.

### Fixed

- A product with no price, no name, no valid link, a custom stock status or more data than one request can carry is now left out of the sync and counted, and an image, category or variation the server would reject is left out of its product, instead of making the whole batch of 100 fail.
- If the hourly check-in is rejected by the server (an error answer, 4xx or 5xx), it now counts as a failure and is written to the logs.
- Browser AI agents that read the checkout tools natively now receive the description of the fields each tool expects.

No database or settings changes: there is nothing to run after updating.

## [2.5.18] - 2026-12-10

### Added

- New "Agencies with access" tab in the panel Settings: you see which agencies can view your store's data, when each one last accessed it and its access log. You can confirm a pending access or withdraw it whenever you want.
- "Sales by agent": the sales agents made in the last 30 days, by agent and by channel. It appears when Trusteed has the data.
- A selector for the trust step of your rules for agents, and the option to block or allow a specific agent.

### Changed

- Rule amounts are shown in the store currency instead of cents, and the "required field" warning appears only when the field is missing.
- When a figure cannot be measured, the panel says "not measured" instead of showing 0.
- Clearer wording of agent actions in receipts and in the trust-step and agents screens.

No database or settings changes: there is nothing to run after updating.

## [2.5.17] - 2026-12-07

### Changed

- The "No digital goods for agents" rule (R048) can now fire. The plugin sends Trusteed which cart items are virtual or downloadable (or gift cards), a signal it never sent before, so the rule you pick in "My rules" blocks agent purchases of those products.

## [2.5.16] - 2026-12-05

### Changed

- Branding cleanup. The admin notice, the Composer metadata and the User-Agent header now use the Trusteed name.

## [2.5.15] - 2026-12-05

Not published as a separate release; included in 2.5.16.

### Changed

- When an AI browser agent signs its visits to your store but not the final order request, the order now keeps the agent attribution. The verified result is remembered only on your server, inside the shopper's WooCommerce session, for 30 minutes and for that same cart; it never travels in a cookie or form field. A later forged signature removes it. The order record says whether the signature was checked on the order request itself or earlier in the session.

## [2.5.14] - 2026-12-05

Not published as a separate release; included in 2.5.16.

### Added

- A new "Agent orders" setting (WooCommerce > Trusteed). It is off by default. When you turn it on, your store opens three protected connections so Trusteed can request shipping rates and create orders for AI agents. Turn it on if you want to receive orders placed by AI agents. When off, agents can still buy through your normal checkout.

### Changed

- The plugin now writes its diagnostics to the WooCommerce logs (WooCommerce > Status > Logs, source "trusteed") instead of the server's PHP error log. Messages are cleaned before they are written: keys, tokens, authorization headers, passwords, e-mail addresses and web-address credentials are masked, and long messages are shortened. Debug messages are only written when WP_DEBUG is on.
- Two labels in the "My rules" panel now explain what the buyer's passkey is ("device sign-in").

### Security

- The values the plugin reads from a link, form or cookie are now unslashed and sanitized or verified before use. The public multi-product purchase link only accepts whole-number product ids and quantities (up to 999 per line) and ignores anything else. The agent identity values on the checkout address and form are sanitized before they are checked, and the password field of the connect form is read untouched, only after the nonce and permission checks. The returns page selector output is now escaped.

## [2.5.13] - 2026-12-05

Not published as a separate release; included in 2.5.16.

### Added

- When an AI assistant buys in your store through Trusteed, the order now gets a private note (only you and your team see it) with context: that an assistant made the purchase on the customer's behalf and when the approval was recorded, in your store's time. The note contains no personal data and does not change how the order is handled.

## [2.5.12] - 2026-12-05

Not published as a separate release; included in 2.5.16.

### Fixed

- The Trusteed panel in your WordPress admin now talks to the Trusteed server your plugin is configured for (for example a staging server) instead of always contacting the production server. The address is only accepted if it is one of the official Trusteed hosts; anything else falls back to the default.
- The "Sync catalog now" button in the settings page now sends your products to Trusteed. Before, it only refreshed the connection and reported success while no product was sent. It now says how many products were synced, and if a request fails it says so instead of reporting success.
- When you connect with your email and password, your store now keeps its own name in Trusteed instead of being named after its web address.
- The "MCP Endpoint" field no longer shows empty after connecting. If the address that was saved is incomplete, the plugin completes it from your store's connection.
- The admin menu no longer shows two "Trusteed" entries. The connection page stays reachable from "Connect your store".

## [2.5.11] - 2026-11-18

### Added

- You can choose the page where your store explains returns and the right of withdrawal (in the Trusteed plugin settings). The plugin tells Trusteed its address, together with your terms page. If you choose none, nothing is sent.

## [2.5.10] - 2026-11-17

### Changed

- My rules now describes the two buyer-intent rules ("Buyer intent required" and "Purchase does not match the request") exactly: what each one checks, which purchases it applies to, and what each available action does, so you can pick the action that fits your store.
- Agent activity shows three more agent actions in plain words (for example "Look up the current checkout conditions") instead of their technical name.

## [2.5.9] - 2026-11-14

### Fixed

- The Spanish panel no longer shows English text left over from the translation: the receipt detail title read "Detalle de Receipt" and now says "Detalle del recibo", the order ID column and the operator agents screen are translated.

## [2.5.8] - 2026-11-12

### Added

- The agent-readiness panel names the new "merchant decision" probe result ("Your choice" / "Decisión tuya") instead of showing it as an unrecognised state.

### Fixed

- The "Client types" labels in the Spanish panel read "Tipos de Client" (a mixed-language leftover); they now say "Tipos de cliente".
- The "ChatGPT / OpenAI" client type description in the Spanish panel read as if a word was missing; it now says "los GPT creados con ChatGPT y Codex".

## [2.5.7] - 2026-11-03

### Fixed

- The idempotency lock on order creation is now atomic, so two simultaneous requests with the same payment reference can no longer both create an order, and a fatal PHP error no longer leaves the lock held for 120 seconds.
- Product changes are synced after WooCommerce has saved the price and stock, and the call to Trusteed runs in a background task instead of slowing down the save.
- When you connect with a dashboard key, the plugin now stores the plugin key that Trusteed issues in exchange, instead of keeping the dashboard key.

### Security

- Agent tokens without a merchant identifier are now rejected, as in the PrestaShop and Odoo integrations. Conforming agents always send it.

## [2.5.6] - 2026-10-31

### Fixed

- My rules always shows a rule that is switched on, even when it is only partly enforced on WooCommerce (for example "approval required"). Before, such a rule stayed active but hidden: it could not be seen or switched off, and the counter showed one rule less.
- Payment methods. With PayPal connected, the credential fields are folded behind "Change credentials" instead of showing empty fields under "Connected". KYApay is named and described correctly in every language: it verifies agent identity and does not charge (the old text described a buy-now-pay-later service).
- The plugin description in the WordPress plugin list is translated, and the email example on the connect form is a generic address.

## [2.5.5] - 2026-10-30

### Changed

- The checkout protection settings are written for merchants (no internal names, metrics or server variables).

### Fixed

- "Test connection" no longer shows "Request error" while Trusteed is serving normally with a non-critical check degraded. A real outage now shows a plain message instead of status codes.
- The MCP endpoint shown after connecting (and published in your llms.txt) is the current discovery endpoint on api.trusteed.xyz, not the retired one. Reconnect, or use "Sync catalog now", to refresh the saved value; the llms.txt already publishes the current endpoint after the update.
- The "enforcement is not configured" notice no longer appears before the store is connected; the connect form is the next step.

## [2.5.4] - 2026-10-30

### Added

- When the store is not connected yet, the panel shows "Connect your store first" with a link to WooCommerce > Trusteed instead of a wall of "could not load" cards.

### Fixed

- The Home card "Agents" no longer says "No agents" when guest agents exist; it now counts guest agents too, and it no longer adds up a number labelled "calls" that only meant "new in the last 30 days". The Agents list now shows "New in the last 30 days" instead of "N purchases".
- "Latest sales to agents" on Home was empty when the purchases came through Trusteed without an agent key; it now uses the same rule as the sales summary. "View receipt" now works: it opens that receipt in Sales > AI sales.
- Trust panel. "Calculated on" shows when the score was calculated (it showed the time of the page load). Orders are labelled "with / without an identified agent" instead of "from humans". Returns and shipping are shown as done, missing, or "We could not check it on your store" (neutral, not counted) instead of a green tick when the store could not be read. The button that creates your signing key is now called "Activate my protection".
- Rules. Unticking a box now sends an explicit "off"; before, the field was erased and the rule's default (often "on") kept applying. Rule descriptions that said "we review" or "we wait" now say what activating does: the order is blocked. The provisional-list notice no longer promises that changes will be saved later.
- Settings > General. On WooCommerce the "failure mode" selector (which did not control checkout) is replaced by a link to WooCommerce > Trusteed, where the real setting lives.
- Texts that promised more than the product does: receipts no longer claim a time-stamp from a third party (they carry Trusteed's signature and issue time), the keys screen no longer says "change them every 90 days" without a button, "Watch" on an agent is described as a note for you that does not restrict purchases, and the payment-order notice no longer says you choose the order there.
- Dates in Orders, AI sales, Keys and other screens follow the panel language (they were always Spanish). The receipts "learn more" link follows the panel language too.
- The password field on the connect form now states the real requirement for new accounts (at least 10 characters with upper and lower case letters, numbers and symbols).

## [2.5.3] - 2026-10-30

### Added

- The plugin now answers `/llms.txt` on your site (only when that address does not exist yet) and adds a link to it in the page header. It points AI agents to your store's MCP endpoint and tells them that buying through the website's own buttons carries no verifiable agent identity. It is plain public text, it changes no checkout behaviour, and it does nothing until the store is connected to Trusteed.
- When an agent order is created and still waits for payment, the agent orders endpoint now also returns `payment_url`, the WooCommerce pay-for-order link, so a person can pay it with your own payment methods. It is only returned while the order is Pending payment, and it is never used to take payment on the agent's behalf.

## [2.5.2] - 2026-10-26

### Added

- Browser agents (browser-use style) that sign their requests with RFC 9421 HTTP Message Signatures are now recognised at checkout, according to the `browser_agent_signature_mode` setting. This release also contains the change below, so it bundles two independent changes.

### Changed

- When the store's rules block an order that an agent placed through Trusteed, the plugin now tells Trusteed why (`reason_category`, `rule_code`, `reason`, `next_action` on the `422 rule_blocked` answer), so the agent knows what to do next instead of getting a bare refusal. With a Trusteed server that sends `agent_reason` the reason is the server's verdict. With an older server the plugin derives a generic reason itself (`merchant_policy` or `checks_unavailable`) and marks it with `reason_source: plugin_fallback` so it is never taken for the server's verdict; it does not stay silent. `rule_code` is kept only if it looks like a rule code (up to 64 characters); anything else is dropped. An error that is not a rule block no longer answers as `rule_blocked` (it uses `order_invalid`).
- The same answer can also say what caused the block when Trusteed knows it: `blocked_item` (a category, a SKU or a digital product type), `published_limit` (the limit the store published, only when the rule that fired has one) and `human_checkout` (a link to your own human checkout, only if you provided one). Each key is checked on its own and dropped if it does not look right.

## [2.5.1] - 2026-10-26

Not published as a separate release; included in 2.5.2.

### Fixed

- When a store requires a verified agent identity, orders that Trusteed creates for a verified agent are no longer blocked by the plugin's own second check. The plugin now passes along the identity level Trusteed resolved (only the four known values are accepted; anything else is ignored). Update the plugin before turning that rule option on.

## [2.5.0] - 2026-10-17

### Changed

- An agent order is no longer marked as paid unless the payment provider confirms the charge. The plugin now checks the payment (Stripe PaymentIntent or PayPal capture) with the credentials of your own account; if it cannot confirm it, the order stays On hold and the agent orders endpoint answers `409 payment_not_verified` (definitive) or `503 payment_verification_unavailable` (provider unreachable or no credentials; Trusteed retries). Review On hold orders from agents in WooCommerce > Orders. If the charge was made on a Trusteed demo account instead of your own, it will not be confirmed by design.

## [2.4.9] - 2026-10-17

Not published as a separate release; included in 2.5.0.

### Fixed

- Variable products now send their variations (price, stock and attributes) with the catalog sync. Before, Trusteed listed a variable product without any variation, so an agent could add it to the cart without choosing one and the store refused to price the order. Variations without a price are skipped. Run "Sync catalog" once after updating so existing products pick them up.

## [2.4.8] - 2026-10-17

Not published as a separate release; included in 2.5.0.

### Added

- The hourly heartbeat now also sends the link, title and last-modified date of your Terms and Privacy Policy pages (only if they are published). Trusteed shows them to agents as imported from your store, separate from the policies you declare. The page content is never sent.

## [2.4.7] - 2026-10-17

Not published as a separate release; included in 2.5.0.

### Added

- Orders paid through PayPal can now be marked as paid on your store. The agent orders endpoint accepts a PayPal capture reference (with `payment_method = paypal`) next to the Stripe PaymentIntent, and titles the payment method as PayPal. Stripe payments are unchanged.

## [2.4.6] - 2026-10-17

Not published as a separate release; included in 2.5.0.

### Added

- "Use my WooCommerce PayPal account" in the Payment methods panel. The credentials already set in WooCommerce PayPal Payments are sent to Trusteed by your site (never through the browser) and kept in sync when you change them; disconnecting PayPal there disconnects it in Trusteed too. Payments go to your own PayPal account. Opt-in.

## [2.4.5] - 2026-10-12

Tagged `v2.4.5` but no GitHub release was created; included in 2.5.0.

### Added

- "Use my WooCommerce Stripe account" in the Payment methods panel. The Stripe key already set in the WooCommerce Stripe plugin is sent to Trusteed by your site (never through the browser) and kept in sync when you change it. Opt-in.
- Purchases paused for your approval show up under My sales, and a notice on Home tells you when one is waiting.

## [2.4.4] - 2026-10-10

### Changed

- My sales: an order placed by an AI agent now shows the agent and the client it declared (for example ChatGPT or Claude), the channel and payment method (for example "Agent · MCP · x402"), and the real total. It used to show "Other channel", "Person" and "0.00 USD". The order number opens the signed Trust Receipt of the purchase. Requires the matching Trusteed API update.
- Security log: an entry without an agent id is no longer labelled "Person"; tool calls are labelled as agent activity.
- Agent readiness: a check without a verdict now says why (needs a setting, waiting for data, does not apply, we will retry) instead of "Not checked"; checks that do not apply are counted apart. The three panels are stacked full width and wide tables no longer overflow their card.

### Fixed

- The capabilities report no longer includes cart signals that no rule reads. The Trusteed API rejected the whole report (HTTP 400), so the rules checks in the dashboard stayed without a verdict.
- A rejected capabilities report is retried after one hour instead of on every page load.

## [2.4.3] - 2026-10-10

Not published as a separate release; included in 2.4.4.

### Added

- The hourly heartbeat now also reports your tax display settings (prices entered with/without tax, and how the shop shows them) so Trusteed can tell whether the catalog price and the price an agent sees are comparable. No customer data.

## [2.4.2] - 2026-10-10

Not published as a separate release; included in 2.4.4.

### Added

- The plugin now reports which cart signals it provides to Trusteed (`POST /api/v1/enforcement/capabilities`, signed with the installation secret) on update, after saving credentials and once a day, so the dashboard can tell which rules your store can actually feed. Network failures are logged and never break the admin.
- An hourly heartbeat (WP-Cron) tells Trusteed the plugin is alive, so a quiet store is no longer reported as out of date.
- When an order is marked Completed, the plugin sends an `order.completed` event (no customer data: id, number, totals, dates and the agent id when present) so Trusteed can compare your shipping promise with real fulfilment times. Requires a connection made with 2.4.1 or later.

## [2.4.1] - 2026-10-09

### Fixed

- Connecting a store never saved its enforcement credentials (installation id, installation secret and WooCommerce webhook secret). Trusteed sent them, but the plugin dropped them before saving, so everything signed with the installation secret was refused: rule snapshots, agent events and the `trusteed/v1/*` endpoints. Stores connected before this fix must reconnect once.
- Reconnecting a store that was already registered did nothing. Trusteed asks for proof that you control the domain; the plugin now answers it automatically by serving a one-time token at `/.well-known/amcp-verify.txt` for up to ten minutes (no file is written).
- The catalog sync was rejected by the Trusteed API (HTTP 400) for any store with product categories, because category ids were sent as numbers instead of strings. Products that do not manage stock also no longer send a null stock quantity, which the API rejects.
- Documentation: the connection steps in the readme and the merchant guide described pasting an API key from the dashboard. The plugin connects with your Trusteed email and password ("Connect my store"); an API key is only for reconnecting an existing store. The guide also states the real requirements (HTTPS, non-Plain permalinks, password rules) and no longer promises an automatic initial catalog sync or a working "Sync" button.
- Known issue: the "Sync" button on the settings page only refreshes the store registration; it does not push the full catalog.

## [2.4.0] - 2026-10-09

Not published as a separate release; included in 2.4.1.

### Added

- A payment method called "Trusteed (agente)" (`trusteed_agent`). It never appears at checkout; it only labels orders that Trusteed creates and charges outside WooCommerce.
- Three REST endpoints under `/wp-json/trusteed/v1/`: `POST /quote` (price, shipping, taxes and discounts calculated by WooCommerce itself), `POST /orders` (creates the order once per Trusteed order id, checks that the total matches the approved one, and runs your store rules) and `POST /orders/{id}/paid` (confirms the payment and reduces stock).

### Changed

- Off by default: nothing is registered unless the option `trusteed_agent_orders_enabled` is set to `yes`.
- A paid amount that does not match the order puts it on hold with a note for you to review; a total that does not match the approved one deletes the order before anything is charged.

### Security

- Every call must carry `X-Trusteed-Signature: t=<unix>,v1=<hmac>` signed with the installation secret, inside a +/-300 second window; a signature is accepted once only. A bad signature gets a plain 401 with no detail.

## [2.3.6] - 2026-10-09

Not published as a separate release; included in 2.4.1.

### Added

- Carts created by Trusteed's MCP carry an origin marker in the checkout link (`trusteed_origin`), so an agent without an identity is treated as an agent, not as a person. Removing the marker from the link only makes the checkout look like any other visitor's; adding it only makes the checks stricter.

### Changed

- When an agent's checkout is stopped because Trusteed could not be reached, the message now says the order could not be verified right now (block checkout answers 503) instead of claiming it failed your rules.
- When the service that stops a signed token from being used twice cannot be reached, the agent is no longer treated as anonymous: its signature did check out, so its identity is kept and the checkout carries a `_agent_token_nonce_unavailable` marker (Trusteed ignores the plugin's allowlist for it). In "enforce" failure mode the agent is held before Trusteed is asked — worded as "could not be verified right now", not as a rule — even if your rules would have let it through; in "observe" it goes through. In both cases the order is not credited to that agent's history, because without the single-use check the token cannot be told from a replay. A token whose signature could not be checked at all (its ID is not among Trusteed's agent keys) is still an invalid token, as before.
- An agent checkout that carries a signed token is held (the agent is told the order could not be verified right now) in both failure modes, "observe" included, when there is no rule snapshot that checks out — Trusteed cannot be reached and there is no recent copy, or the snapshot Trusteed sent does not check out even after downloading its signing keys again. Without the snapshot the token cannot be checked, so letting it through would let a forged token pass. Trusteed is not asked in that case and the token is not used up. A person's checkout is never held by this.
- When Trusteed does not answer and the rule snapshot does not check out, your store-wide limits in that snapshot are not applied (they may not be yours) and an agent checkout is held in both failure modes; a person's checkout goes through. With a snapshot that checks out, nothing changes: your limits still apply to everyone and the failure mode decides for agents.
- The agent keys in the rule snapshot are read in both the current list format and the older per-agent format; a malformed entry for an agent no longer hides a good key listed before it.
- With the Trusteed AgenticTools plugin (2.0.3 or later) also active, this plugin is the one that evaluates the classic and the block checkout, with or without an agent token; AgenticTools stands aside on those two paths (it still evaluates orders created through the WooCommerce REST API, which this plugin does not evaluate). Before, an agent token was evaluated by both plugins, twice per checkout, and the two token formats could disagree.

### Fixed

- A valid agent token minted by Trusteed's own contract was rejected as invalid (`_agent_token_jti_missing`). The plugin required a `jti` claim that the canonical token (the schema, the server verifier and the repository's token generator) does not carry: its single-use identifier is `nonce`. The plugin now reads `nonce` (16–64 characters, letters, digits, `_` and `-`) as the single-use identifier it sends to the call that stops a token from being used twice; `jti` is only accepted as a legacy alias when `nonce` is absent, and `nonce` wins if both are present and differ. A token with neither, or with a malformed one, is still an invalid token (the `_agent_token_jti_missing` / `_agent_token_jti_malformed` markers are kept and now cover the nonce) and nothing is spent on the server. Strictly tighter than before in one respect: a `jti` between 65 and 128 characters, or a `nonce` outside that alphabet, no longer passes.
- If the Trusteed API was unreachable, slow, rate-limited or returned an error, the "enforce" failure mode blocked every checkout — people included. Now the failure mode only applies to checkouts started by an AI agent. A person's checkout goes through; the only thing that can still stop it during an outage is one of your own store-wide limits (for example your maximum order amount), checked against the last rules the plugin downloaded.
- An unexpected error of the plugin's own while checking an order (token verification, the offline safety valve or the rules client) no longer aborts a person's checkout. An agent's checkout is held in every failure mode, worded as an outage and not as a rule; a person's goes through. The error class is logged, never its message.
- A store whose merchant ID is not configured (the plugin is not connected to Trusteed) no longer blocks anyone at checkout: there are no rules to check against, so neither people nor agents are held.
- During an outage, agent-only rules are no longer applied to people's checkouts.
- The "enforcement indeterminate" signal sent to Trusteed when an agent checkout could not be evaluated was never sent. It is now.
- An agent that only sent its signed token (in the checkout link, the checkout form or the block checkout request, in the `_trusteed_agent_token` field) was treated as a person. It is now treated as an agent, and a token that is not even well-formed counts as an invalid agent token, never as "no token".
- A checkout link whose agent parameters were written as a list (for example `?trusteed_agent_token[]=x`) made the checkout page fail with a server error. The page now loads and the checkout is treated as an agent's with an invalid token.
- Large rule snapshots are now read. When your rules pass about 50 KB (for example, with many registered agents) Trusteed sends them compressed, and the plugin could not read them: with the change above, every agent checkout with a signed token would have been held. They are now decompressed only after their signature checks out, and never beyond 2 MB; one that still cannot be read counts as "Trusteed cannot be reached", not as a snapshot that does not check out.
- An unexpected error while reading the cart or the order to build the checkout evaluation (before the check itself ran) could still abort a person's checkout. It is now handled like any other internal error of the plugin: a person's checkout goes through, an agent's is held as an outage and not as a rule, and only the error class is logged.

### Security

- An order was credited to whatever agent ID came in the checkout link, with nothing proving it — anyone could pin their orders, refunds and cancellations on another agent's history. Now an order is credited to an agent only when that agent's signed token checks out for that same ID. A link that names one agent and carries another agent's token is treated as carrying an invalid token. Through the WooCommerce REST API, the agent-credit fields of an order can no longer be written; the order keeps what it had.
- An agent ID that was only stated (in the checkout link) and not proven by a valid signed token was still sent to Trusteed as the agent's identity. Trusteed keeps each agent's history (orders, refunds, disputes, failed checkouts) under that ID, so an agent could borrow another agent's record, and anyone could use up another agent's counters with a made-up token. Now only an ID proven by a valid token is sent. Any other agent checkout is checked as an agent without an identity: your agent rules still apply, and if you have the rule that requires a verified agent identity (R001) turned on, it blocks the checkout. A token that cannot be checked (for example, signed by a key Trusteed does not know) now counts as an invalid token.
- The rule snapshot is only used once its signature checks out. Before, if Trusteed's signing keys could not be downloaded (or the PHP `sodium` extension was missing) the plugin read the snapshot without checking it and used its agent keys and its rules as if they were genuine.
- A rule snapshot whose signature does not check out is no longer retried against Trusteed's signing keys on every checkout: after one failed re-download the result is remembered for 60 seconds (WordPress transient), per server and per signing key (`kid`) of the snapshot, so a legitimate key rotation is not mistaken for tampering just because another attempt failed a moment earlier. If the transient cannot be written, the plugin retries as before.
- The signed `validUntil` of the rule snapshot is now checked. A snapshot that is already expired (for example an old, validly signed one replayed by an attacker on the network) counts as "no snapshot that checks out"; a cached copy that outlived its own `validUntil` is not used. A snapshot without `validUntil`, or with one the plugin cannot read, is treated the same way (see the next entry).
- A snapshot response larger than 4 MiB is refused before it is verified, and a signed token or snapshot whose header carries a `crit` field (RFC 7515) is rejected, because the plugin understands no critical extensions.
- A rule snapshot signed by Trusteed always carries its expiry date (`validUntil`, ISO-8601 with time zone). One that arrives without it, or with one the plugin cannot read (a number, a relative date such as "tomorrow", an impossible date), now counts as "no snapshot that checks out", exactly like an expired one: it is never reported as tampered, because its signature did verify, and neither a freshly served copy nor a cached one is used. Before, a missing date meant the copy never expired. The agent-token check already rejected a `crit` header (RFC 7515).

## [2.3.5] - 2026-09-09

### Fixed

- When Trusteed rejected a request, the plugin showed you its machine code instead of the explanation that came with it. You saw "API error 409: wrong_deployment" where the server had actually sent a sentence telling you what happened and what to do about it. The sentence now wins; the code is still available to the plugin.

## [2.3.4] - 2026-09-03

### Added

- A check that could not run now says why in one of four groups — nothing to do, needs configuration, waiting for data, or one of our own checks failed — instead of one flat list of unexplained grays.
- The panel now shows which of our servers answered your request, a short opaque label. Useful when comparing what you see here with what support sees; it never reveals a hostname or service name.

## [2.3.3] - 2026-08-29

### Added

- Settings now lets you choose which tools your store serves to agents. If you never saved a list, the panel tells you that what you serve is the basic set the platform ships with — not a choice of yours.
- A button to re-run the readiness check without waiting for the daily sweep, and the panel remembers what changed since the previous run.

### Changed

- Our own outages no longer count as your store's mismatches. The panel keeps them separate, because there is nothing you can do about them.

## [2.3.2] - 2026-08-29

### Added

- Findings now carry a link to where each one is fixed, and the merchant's own claims (delivery promise and the rest) appear with the backing each one has.

### Changed

- A store with no run yet reads as "checking" instead of "checked once a day" — opening the panel already triggers the first run in the background.

### Fixed

- The agent readiness page shipped without its stylesheet, so the panel rendered unstyled.
- The panel could show its shell in one language and the diagnosis in another. The resolved language now travels with the texts instead of being detected twice.

## [2.3.1] - 2026-08-27

### Fixed

- Critical: 2.3.0 shipped a PHP parse error in the admin router, so activating it broke the entire WordPress admin, not only the Trusteed pages. Every PHP file in the plugin is now syntax-checked before release.
- The Agent Readiness page rendered the Trust Center instead — the SPA mount validates the section against an allowlist that `agent-readiness` had never been added to, so it fell back silently.

## [2.3.0] - 2026-08-27

### Added

- The agent readiness dashboard ships in the admin panel. It contrasts what your store advertises against what it actually answers, in 16 checks, and shows all sixteen — not only the failures. A check that could not run says why (store not connected, no delivered orders yet, nothing to compare this time) instead of leaving a gap that reads like a fault.

### Fixed

- The diagnosis was written in Spanish inside the API and shown verbatim, so a merchant using the panel in English read English headings above Spanish findings. The checks now emit language-neutral codes and the text is composed when served, in the language you are using.
- Check C1 ("you advertise tools your store does not serve") counted the full public catalogue as served when no tool list was configured, reporting 46 of 48 answering when the server actually serves 12. It failed in the flattering direction, which is the one this panel exists to catch.
- Check C6 ("you advertise as available something that is switched off") reported a capability as off whenever its flag was unset, including flags that are on by default. It was a false alarm on every store.

## [2.2.2] - 2026-08-17

Not published as a separate release; included in 2.3.0.

### Fixed

- IPv6 API hosts were never matched at all. `parse_url()` returns them bracketed (`[::1]`), so the loopback check silently failed.
- Uninstalling left 21 option rows behind, including three encrypted secrets (`trusteed_embed_wp_secret`, `trusteed_enforcement_hmac_secret`, `trusteed_woo_webhook_secret`) and the legacy `amcp_*` aliases that the option accessor still reads as a fallback — so a reinstall could resurrect a stale secret. `uninstall.php` now clears all three option namespaces (`agenticmcp_*`, `trusteed_*`, `amcp_*`) plus the cached snapshot and JWKS transients, as PRIVACY_POLICY.md promises. A test now scans the source for every writable option key and fails if the uninstall list falls behind.
- Documentation: the deactivation FAQ claimed deactivating disconnects the store immediately and that "no residual data remains on our servers" — neither was true. Deactivation is inert; disconnecting expires the API key and marks the store inactive but retains the store record and previously synced products. The FAQ now describes what actually happens and points to the deletion-request route.
- Documentation: the catalog was described as syncing "variants and reviews". Neither is sent — only the parent product of a variable product, and no reviews or ratings. The transmitted field list is now exact.
- `Tested up to` / `WC tested up to` disagreed between readme.txt (6.9 / 10.6) and the plugin header (6.7 / 9.5), and neither figure had actually been verified against those versions. Verified by installing WordPress 7.0.4 + WooCommerce 11.0.1 on PHP 8.2 and activating the plugin: clean activation, no fatal errors, `init` runs correctly. `Tested up to` / `WC tested up to` now read 7.0 / 11.0 in both files, matching what was actually run. `.wp-env.json`'s local dev pin updated to the same versions.
- Documentation: corrected links that returned 404 — `trusteed.xyz/developers`, `/privacy` and `/terms` need the `/en/` language prefix, and `/support` does not exist (replaced with the contact form and GitHub issues).
- Documentation: trust receipts were described as "proof of the actual transaction in case of any dispute". The product itself says the opposite: a verifiable integrity proof, not ready-made dispute evidence for a bank or court. Corrected to match.

### Security

- The API client tolerated a private-range or loopback API base URL (`10.*`, `172.16–31.*`, `192.168.*`, `localhost`, `127.*`) in **every** environment, so an install whose API URL had been redirected would send its `X-AgenticMCP-Key` credential to an internal address over plain HTTP. That dev override is now opt-in, off by default, and enabled only via `TRUSTEED_ALLOW_LOCAL_API_BASE` or a `local` WordPress environment type — matching the `WP_DEBUG` gate the token broker already applied.
- Cloud instance-metadata and IPv6 internal addresses are now blocked outright, in every environment including the dev override — `169.254.0.0/16` (IMDS), Alibaba `100.100.100.200`, `metadata.google.internal`, IPv6 unique-local `fc00::/7`, and link-local `fe80::/10`. Previously, enabling local development re-opened all of these.

## [2.2.1] - 2026-08-17

### Fixed

- `browse_categories` fed the same delimiter-wrapped string to both the machine-readable and narrated response channels, so a category name surfaced with `<<<MERCHANT_CONTENT_START>>>` / `<<<MERCHANT_CONTENT_END>>>` markers in the machine channel. Now unwrapped there; the delimiters stay only in the narration, where they signal "this is merchant data" to the agent.
- Rule R047 (minimum contribution amount) had no form field in the admin panel — its parameters existed in the schema but could only be set via the API.
- `MerchantCheckoutConfig` had translated copy for an empty state that was never rendered, so a merchant with no configured payment rails saw an unexplained empty list.
- The admin panel bundle shipped unminified (869 KB / 25,064 lines instead of the 490 KB / 41 lines the documented build command produces). Rebuilt from source.

## [2.2.0] - 2026-07-30

### Changed

- Admin SPA bundle rebuilt with the receipt ZIP download button, which states plainly that the export is a verifiable record of the signed operation context (it does not prove the agent's identity), not dispute evidence.

### Fixed

- Rule R036 (max line-item value) read its cap from `maxCents`, copied from R035. The canonical parameter is `maxCentsPerLine` — the only key the merchant panel accepts — so a merchant-configured cap never reached the check.
- The cross-language conformance test resolved its fixture through a development-only path and failed in the published repository.

### Security

- The agent token verifier treated `exp` and `iat` as optional — both guards hung off `> 0`, so a token that simply omitted the claim skipped the check entirely. Without `exp` it never expired; without `iat` it had no maximum age. Both are now mandatory, and a non-numeric value is rejected rather than cast.
- An `iat` in the future is now rejected (30s clock skew tolerated). Combined with the max-age window it gave a sliding lifetime, so the token effectively never grew old.

## [2.1.0] - 2026-07-23

### Changed

- Internal classes, option keys, and REST routes renamed `Amcp_`/`amcp_` to `Trusteed_`/`trusteed_`. Back-compat preserved: existing installs keep working (legacy options are still read as a fallback, legacy REST namespaces stay registered, legacy encrypted values still decrypt).
- Hardening in billing webhooks, checkout enforcer, catalog sync, and cart signals.

### Fixed

- R043 HITL payload is now plumbed through end-to-end, so a BLOCK can surface a human-in-the-loop freeze instead of a hard block that loses buyer intent.
- Critical: the compiled admin SPA bundle was missing from the distributed package entirely; the Trusteed admin panel rendered a "bundle not compiled" error on every install.

## [2.0.2] - 2026-07-12

### Added

- An offline safety-valve evaluator that enforces the same universal merchant rules locally when the remote rules-evaluation API is unreachable, instead of only falling back to a blanket allow/block policy.

### Fixed

- Checkout enforcement was skipped entirely for organic (human, non-agent) checkouts — merchant rules such as maximum order amount, blocked countries, and business-hours restrictions never ran unless an agent token was present. These rules now apply to every checkout regardless of agent presence.

## [2.0.1] - 2026-06-29

### Changed

- Replaced decorative emoji icons in the admin SPA with plain text.

### Fixed

- Critical: the plugin did not activate in 2.0.0. A half-finished `AGENTICMCP_*` to `TRUSTEED_*` rename left `class-plugin.php` referencing an undefined class, undefined constants and non-existent classes, causing a fatal "class/constant not found" on activation. The plugin now boots cleanly.
- Stale `AgenticMCP_Cart_Bridge` references in the checkout enforcer and multi-add handler (the class was renamed to `Trusteed_Cart_Bridge`) fired a fatal error on the checkout page.
- The admin SPA loader referenced the undefined `AGENTICMCP_API_BASE` constant, a fatal on PHP 8 on every admin page load.
- `build-zip.sh` now references the real entrypoint (`trusteed-for-woocommerce.php`).

### Security

- `create_cart` now forwards the agent's JWS token (`amcp_agent_token`) through to the checkout URL, so signature and replay verification (R002) runs on the normal flow (previously the token was silently dropped).
- The REST API client now validates the API base URL against an exact host allowlist before sending the bearer key; a tampered `amcp_api_base_url` can no longer exfiltrate credentials to an arbitrary HTTPS host.

### Removed

- An orphaned, unmounted admin SPA component with an incompatible auth contract.

## [2.0.0] - 2026-05-24

Not published as a separate release; included in 2.0.1.

### Added

- `create_cart` MCP tool now POSTs to the real WP cart bridge endpoint instead of returning a generic `/cart` URL, enabling agent_id and agent_token forwarding for enforcement.
- New `POST /plugin/catalog/delete` handler: soft-deletes products marked for deletion in WP admin.
- Agent-event webhook retries on 5xx with exponential backoff (60s / 120s / 240s, max 3) via WP-Cron.
- Bilingual admin notices (EN + ES) guide merchants through reconnect and missing-HMAC scenarios.

### Changed

- Backward-incompatible (requires re-Connect after upgrade): onboarding now provisions and persists `enforcement_installation_id`, `enforcement_hmac_secret` and `woo_webhook_secret` returned by the backend. Plugins upgraded from 1.x without re-Connect show an admin notice prompting the merchant to reconnect.
- `/plugin/disconnect` is now a 2-phase flow with a confirmation token and 5-minute TTL.
- Reconnect requires domain-ownership proof via a `/.well-known/amcp-verify.txt` challenge.
- Currency and tags are now ingested from real WooCommerce values (previously hardcoded USD and empty tags).
- The legacy `s=dev-bypass` HMAC placeholder is no longer emitted: the plugin returns `null` and skips dispatch when the enforcement secret is empty, with an admin notice.
- Catalog sync records `last_sync_attempt` and `last_sync_success` separately.
- Default `AGENTICMCP_API_BASE` consolidated to `https://api.trusteed.xyz`.
- Versioned encryption prefix (`amcp_enc:`): legacy plaintext options decrypt transparently and re-encrypt on next save.

### Security

- Store URL is validated against IPv4 RFC1918, IPv6 ULA/link-local and cloud IMDS endpoints (SSRF hardening).
- WP-Cron retry payload is validated against a 7-step shape (merchantId, installationId, allowed event kinds, body size cap 64 KiB).
- Closes 10 audit gaps plus 6 high and 11 medium findings from an internal security and code review (including cross-merchant takeover and a disconnect denial of service).

## [1.0.0] - Date not recorded

Not published as a separate release; included in 2.0.1.

### Added

- Initial release.
- Catalog sync via WooCommerce hooks (create, update, delete, stock changes).
- Cart bridge with native WooCommerce checkout URL generation.
- Settings page with connection test and manual sync.
- Billing webhooks for SaaS subscription lifecycle.
- HPOS and Cart/Checkout Blocks compatibility.
- Full i18n support (English + Spanish).
