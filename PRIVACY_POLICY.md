# Privacy Policy: Trusteed for WooCommerce

**Last updated:** 2026-12-19
**Plugin version:** 2.5.24

This policy describes what the Trusteed for WooCommerce plugin sends from your store to Trusteed, and what it does not send. It applies to this plugin. For the complete Trusteed privacy policy, visit https://trusteed.xyz/en/privacy

## What Data Is Sent to Trusteed

### Product catalog

When your store is connected, the plugin sends your public product catalog: id, name, SKU, regular and sale price, currency, stock status and quantity, permalink, full and short descriptions, categories, tags, image URLs with alt text, and up to 100 variations per product. It is sent when you press "Sync catalog now" and in the background after product changes and at the hourly check-in described below. When a product is deleted, its id is sent to mark it unavailable.

### At every checkout, including ordinary customers' checkouts

At every checkout (classic and Blocks), including checkouts by ordinary customers with no AI agent involved, the plugin asks Trusteed to check your rules. For that it sends: cart total, currency, number of lines, coupon codes, for each line the product id, quantity and unit price, the product categories, the billing country and shipping country, the id of the payment method chosen, a few yes/no signals about the cart and address (for example whether a shipping address looks like a PO box or a mail forwarder), and the identifier of the AI agent, if one is acting. The street address itself is not sent.

### Orders

- Every order marked **Completed**, agent or not: order id, order number, currency, total and dates. If the order was placed by an agent, the references that link it to that agent's purchase are included.
- Orders placed by an agent only: the agent identifier, the order, and the total when the order is created, refunded or cancelled.

### Hourly and daily

- Hourly: your tax settings, and the address, title and date of your Terms, Privacy and Returns pages.
- Daily, and right away when that checkbox changes state in the WebMCP bridge settings: the plugin version, its settings, which cart signals the plugin provides, whether Agent orders is on, whether the bridge's «Catalog and score for browser agents» setting is on (`networkToolsEnabled`, true only if that separate plugin is active and the setting is on; off by default) and the current UTC time (`sentAt`). The report is signed with your installation's secret. If your store server's clock is off by more than 10 minutes, Trusteed does not turn that setting on until the time is corrected; turning it off always applies.

### When you connect and when you use the panel

- When you connect with an account: the email address and password you enter, your store address, store name and WooCommerce version. When you connect with an API key: that key, your store address and the WooCommerce version.
- When you open the Trusteed panel in the WordPress admin: your WordPress user id.

### Only if you turn it on

If you enable the Stripe or PayPal option under Payment methods, the plugin sends from your server to Trusteed your Stripe API key, or the PayPal client id, secret and mode set in WooCommerce PayPal Payments. They are sent when you turn the option on and again if those credentials change. This option is off by default. Only restricted Stripe keys (`rk_`) are accepted. To stop sharing the key, use the deactivate button in the panel and revoke the key in Stripe.

## What Data Is NOT Sent

- Customers' names, email addresses, phone numbers and postal addresses
- Card numbers or payment tokens (Trusteed never sees card numbers)
- Cookies or browsing sessions of your shoppers
- WordPress usernames, passwords or roles (only the user id described above)

## Where Data Is Stored

Data sent to Trusteed is stored on Trusteed servers and sent over encrypted connections (HTTPS).

## Data Retention

- Data is kept on Trusteed servers for as long as your store is connected.
- Uninstalling the plugin asks Trusteed to deactivate your store and deletes the plugin's settings and stored secrets from your WordPress database. It does not delete the data Trusteed already holds.
- Disconnecting from the plugin settings expires your API key and marks the store inactive. Your store record and previously synced products are retained (products are marked unavailable), so that reconnecting restores the store without a full re-sync.
- To have your data erased, write to the privacy contact below.

## Third-Party Access

Catalog data held by Trusteed may be queried by AI agents (such as Claude, ChatGPT and other MCP-compatible agents) when they search for products on behalf of buyers. Your data is never sold to third parties.

## Data Protection Officer (DPO)

For any privacy-related inquiries, contact our DPO:

**Email:** privacy@trusteed.xyz

## Your Rights

As a merchant using this plugin, you have the right to:

- **Access**: Request a copy of the data stored about your store
- **Rectification**: Update your catalog data by syncing from WooCommerce
- **Erasure**: Request deletion by emailing the DPO; disconnecting alone does not delete data
- **Restriction**: Deactivate the plugin to stop all data transmission while retaining your configuration
- **Portability**: Request your data in a machine-readable format
- **Objection**: Object to the processing of your data by contacting the DPO

To stop agents from reaching your store, disconnect it in the plugin settings. To have stored data erased, send an email to privacy@trusteed.xyz.

## Disclaimer

This privacy policy applies to the Trusteed for WooCommerce plugin. For the complete Trusteed privacy policy, visit https://trusteed.xyz/en/privacy
