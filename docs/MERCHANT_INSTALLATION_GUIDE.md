# Trusteed for WooCommerce: Merchant Installation Guide

A step-by-step guide to connect your WooCommerce store to Trusteed, so that you decide what AI shopping agents may do in your store.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Installation](#2-installation)
3. [Your Trusteed Account](#3-your-trusteed-account)
4. [Connect Your Store](#4-connect-your-store)
5. [Catalog Sync](#5-catalog-sync)
6. [Verify Everything Works](#6-verify-everything-works)
7. [Optional Settings](#7-optional-settings)
8. [Troubleshooting](#8-troubleshooting)
9. [Support](#9-support)

---

## 1. Prerequisites

Before installing, make sure your site meets these requirements:

| Requirement     | Minimum Version                  |
| --------------- | -------------------------------- |
| WordPress       | 6.0 or later (tested up to 7.0)  |
| WooCommerce     | 8.0 or later (tested up to 11.0) |
| PHP             | 8.1 or later                     |
| SSL Certificate | Required (HTTPS must be enabled) |

You will also need:

- **Admin access** to your WordPress dashboard
- **At least one published product** in WooCommerce (so the sync has something to send)
- Outbound HTTPS access from your server to `api.trusteed.xyz`

### How to check your WooCommerce and PHP versions

1. Go to **WooCommerce > Status** in your WordPress admin menu
2. Look for the "WC Version" field under "WordPress Environment" and the "PHP Version" field under "Server Environment"
3. If your WooCommerce version is below 8.0, update WooCommerce. If your PHP version is below 8.1, ask your hosting provider to upgrade it

---

## 2. Installation

> **The plugin is not listed in the official WordPress.org plugin directory.** Searching for it
> under **Plugins > Add New** in your WordPress admin will not find it. Install it by uploading the
> `.zip` file from GitHub Releases, as described below.

### Install the `.zip` from GitHub Releases (recommended)

1. Open the [latest release page](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases/latest) on GitHub
2. Under **Assets**, download the `trusteed-agentic-commerce-woocommerce-<version>.zip` file
3. Log in to your WordPress admin dashboard
4. Go to **Plugins > Add New > Upload Plugin**
5. Click **Choose File** and select the `.zip` file you just downloaded
6. Click **Install Now**
7. Once installed, click **Activate**

If you need a specific older version instead of the newest one, every published version is listed on
the [Releases page](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/releases).

After activation, a new **Trusteed** menu appears in your WordPress admin. Until the store is connected, its panel shows a link, **WooCommerce > Trusteed**, that opens the connection page.

---

## 3. Your Trusteed Account

You do **not** need an API key to start. The plugin connects with the email and password of your Trusteed account:

- **No account yet:** type the email and a password you choose, and the account is created automatically. A new password needs at least **10 characters** with upper- and lowercase letters, a number and a symbol.
- **You already have an account:** use the same email and password.
- **Your account signs in with Google:** it has no password, so the connection form cannot authenticate it (it answers "Invalid credentials").

Your store must also meet two conditions, or the connection is refused:

- It must be reachable from the internet over **HTTPS**. A local store needs a public tunnel (for example ngrok); local and private addresses are rejected.
- WordPress **Settings > Permalinks** must not be set to _Plain_ (WooCommerce's REST API does not work with plain permalinks).

> **Keep your password private.** The plugin sends it once to Trusteed over HTTPS and then stores only the credentials it receives back, encrypted.

---

## 4. Connect Your Store

1. In your WordPress admin, open the **Trusteed** menu and follow the **WooCommerce > Trusteed** link (or go to `admin.php?page=agenticmcp-settings`)
2. On the **"Connect your store to Trusteed"** screen, enter your **email** and **password**
3. Click **"Connect my store"**
4. Wait a few seconds. The page reloads and shows a **green "Connected" badge** and your store's **MCP endpoint**
5. **Test connection** checks the link at any time

If you see a red message instead, check the [Troubleshooting](#8-troubleshooting) section below.

### Alternative: connect with an API key

Under **"Prefer not to use a password?"** the page offers **"Connect with API key"**. Use it only to **reconnect a store that already exists** in Trusteed, with a key issued for that store. It cannot create a new store, and it does not set up the checkout-check secrets that **"Connect my store"** does. A key from the _Developers_ page (`agnt_...`) is an agent key and is not accepted here.

### Reconnecting a store

If the store was already connected with your account, Trusteed asks you to prove you control the domain before it issues new credentials. The plugin does it for you: it publishes a one-time token at `/.well-known/amcp-verify.txt` for a few minutes and removes it afterwards. If your web server does not pass `/.well-known/` requests to WordPress, allow them and connect again.

---

## 5. Catalog Sync

**Connecting your store does not send your catalog at that moment.** The plugin sends it in the background:

- After the plugin's next **hourly check-in** with Trusteed, a full sync is queued if the store has never synced or the last full sync is more than about 4.5 hours old. It sends one page of 100 products per background task and resumes where it stopped if a batch fails.
- From then on, a product is sent whenever it is **created, edited or deleted** (including moving it to the trash), or its **stock changes**.

All of this relies on your site's **scheduled tasks** (Action Scheduler, which WooCommerce includes, or WP-Cron) running. On a site with very little traffic, or with WP-Cron disabled and no server cron, they may not run on time.

To send the catalog right away, use the **"Sync catalog now"** button on the connection page (see [Manual sync](#manual-sync)).

**What gets synced** (published products only):

- Product name, SKU, description and short description (HTML tags removed)
- Regular price and sale price, and the store currency
- Product images (URLs and alt text; images are not uploaded)
- Categories and tags, and the product type
- Stock status and quantity
- The link to the product
- Variable products: **their variations** (up to 100 per product), each with its title, price, SKU, stock and attributes

A product with no price, no name or no valid link is left out of the sync and counted, instead of making the whole batch fail.

**What does NOT get synced:**

- Customer data (names, emails, phone numbers, addresses)
- Product reviews and ratings
- Private or draft products

The plugin also sends some order and checkout data, described in [What leaves your store](../README.md#what-leaves-your-store) and, request by request, under **External services** in [`readme.txt`](../readme.txt).

### Manual sync

The **"Sync catalog now"** button sends all your published products to Trusteed and tells you how many were synced; if a request fails it shows the error instead of a success message.

To push the whole catalog from the command line instead (for example, on a server without access to the settings page), run this from the WordPress root with WP-CLI, as an administrator:

```
wp eval 'echo json_encode( ( new Trusteed_Catalog_Sync( new Trusteed_Api_Client() ) )->sync_full_catalog() );' --user=admin
```

It prints `total_synced`, `total_created`, `total_updated` and `total_errors`. A run with `total_errors` greater than 0 means the API rejected a batch; check **WooCommerce > Status > Logs** (source `trusteed`).

---

## 6. Verify Everything Works

### Check 1: Connection status

Open the connection page (**WooCommerce > Trusteed**). You should see:

- A **green "Connected" badge**
- Your store's **MCP endpoint**
- A **Last sync** date once the first sync has run

### Check 2: Your catalog is visible to agents

Ask the MCP endpoint shown on the connection page directly (replace `<endpoint>` with it):

```
curl -s -X POST <endpoint> \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_products","arguments":{"query":"a word from one of your products"}}}'
```

The response should list your products with prices and images. Zero results right after connecting is expected until the first sync has run (see [Catalog Sync](#5-catalog-sync)).

### Check 3: Test with an AI agent

1. In an AI assistant that supports MCP connectors (for example Claude or ChatGPT), add your store's MCP endpoint as a connector
2. Ask the agent: _"Search for products in this store"_
3. The agent should return products from your catalog

### Check 4: Automatic sync

1. Go to **Products** in WooCommerce and edit any product
2. Change the price and click **Update**
3. Wait a minute (the update is sent in the background), then run the search from Check 2 again
4. The product should now show the new price

### Check 5: Your panel

Open the **Trusteed** menu. It has seven entries: **Home**, **My sales**, **Agents**, **My rules**, **Payment methods**, **Trust** and **Settings**. Under **My rules** you choose which rules are on and how far agents may go; under **My sales > To approve** you decide on the purchases that a rule paused for your approval.

---

## 7. Optional Settings

On the connection page (**WooCommerce > Trusteed**), under **Checkout protection**:

| Setting                         | Default                | What it does                                                                                                                                                                                                                                                                      |
| ------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| If Trusteed does not answer     | **Block (recommended)** | An AI agent that cannot be checked does not get through; shoppers are not blocked because of it. **Allow and record** usually lets the checkout through and records the missed check (an agent whose identity cannot be verified is still stopped). It takes effect after you deactivate and activate the plugin. |
| Browser agents with a signature | **Observe**            | Checks the signature of an AI agent that browses your site and records it, changing nothing. **Enforce** only takes effect once Trusteed enables full signature verification. **Off** does not check signatures.                                                                    |
| WebMCP checkout tools           | **Off**                | Adds tools to your checkout page for AI agents that browse your site. They never place the order or charge: the buyer confirms.                                                                                                                                                  |
| Agent orders                    | **Off**                | Lets Trusteed request shipping rates and create orders in your store for AI agents. A payment is marked as paid only after your own Stripe or PayPal account confirms it; otherwise the order is put **On hold**. Payments that an agent settles itself are in testing (no real money). |

Below it, **Returns and withdrawal page** lets you choose the published page that explains returns and the right of withdrawal. If you choose none, the WooCommerce "Refund and returns" page is used when it is published.

A rules check waits at most 5 seconds at checkout. If Trusteed does not answer, the plugin applies a limited set of your store-wide rules locally; see the README for details.

### Disconnect and uninstall

- **Disconnect store** (connection page) expires your API key, marks the store inactive so agents can no longer reach it, and removes the plugin's stored credentials from your site. Catalog data already synced is kept so that reconnecting needs no full sync; to have it erased, follow the [Privacy Policy](https://trusteed.xyz/en/privacy).
- **Deactivating** does not disconnect the store: disconnect first.
- **Uninstalling** asks Trusteed to deactivate the store and then removes all the plugin's settings and stored secrets from your database.

---

## 8. Troubleshooting

The plugin writes its diagnostics to **WooCommerce > Status > Logs**, source `trusteed`. Keys, tokens, passwords and email addresses are masked.

### Problem 1: The connection form shows an error

**Cause and solution, by message:**

- **"Invalid credentials":** the email exists but the password does not match, or the account signs in with Google and has no password. Use the account's password, or create a separate account with a password.
- **Password rejected for a new account:** it needs at least 10 characters with upper- and lowercase letters, a number and a symbol.
- **Invalid store URL:** the site must be public and use **HTTPS**; local and private addresses are refused.
- **Domain verification required:** the store was already connected with this account. Make sure `/.well-known/` requests reach WordPress and connect again.
- **Wrong deployment:** this Trusteed installation does not host WooCommerce stores; the message names the one that does.
- **Too many attempts:** the form allows 10 attempts per 15 minutes. Wait and try again.
- **A network error:** verify your server can make outbound HTTPS requests to `api.trusteed.xyz`; some hosts block them.

### Problem 2: Product count is zero after connecting

**Cause:** The first sync has not run yet, no published products were found, or the sync failed.

**Solution:**

- Confirm you have at least one product with status "Published" (not Draft or Private)
- Click **Sync catalog now**, or run the [manual sync](#manual-sync) command
- Check that your site's scheduled tasks run (**WooCommerce > Status > Scheduled Actions**, and WP-Cron if it is enabled)
- Check **WooCommerce > Status > Logs** (source `trusteed`) for error messages
- If using a caching plugin, clear your cache and try again

### Problem 3: Products are outdated after editing

**Cause:** The background task has not run yet, WooCommerce hooks did not fire, or a caching layer intercepted the update.

**Solution:**

- Wait a few minutes, then save the product again or click **Sync catalog now**
- If you use an object caching plugin (Redis, Memcached), flush the cache
- If you use a staging/production workflow, ensure the plugin is active on the production site

### Problem 4: Plugin conflicts or white screen

**Cause:** Another plugin or theme is conflicting with the plugin.

**Solution:**

- Deactivate all other plugins temporarily
- Activate them one by one to identify the conflict
- If the issue is with a specific plugin, contact support@trusteed.xyz with the plugin name and error details
- Check your PHP error log (`wp-content/debug.log`) for specific error messages

### Problem 5: Slow initial sync for large catalogs

**Cause:** Stores with thousands of products take several minutes for the first sync.

**Solution:**

- The automatic sync works in pages of 100 products, one page per background task, so it may take several hourly cycles on a large store
- The **Sync catalog now** button runs in your browser request: for large catalogs, keep the page open or use the [manual sync](#manual-sync) command
- If the sync times out, run it again
- For stores with 10,000+ products, consider running the sync during low-traffic hours

### Problem 6: `/llms.txt` or `/.well-known/` addresses do not answer

**Cause:** The plugin only answers these addresses when the store is connected and nothing else on your site (a physical file or another plugin) serves them. For `/.well-known/`, your web server must also pass the request to WordPress.

**Solution:** Remove or rename the conflicting file, or allow the request in your web server configuration.

---

## 9. Support

If you need help or have questions:

- **Email:** support@trusteed.xyz
- **Issues:** [GitHub](https://github.com/Trusteedxyz/agentic-commerce-woocommerce/issues)

When contacting support, please include:

- Your WordPress version (found in **Dashboard > Updates**)
- Your WooCommerce version (found in **WooCommerce > Status**)
- Your PHP version (found in **WooCommerce > Status > Server Environment**)
- The error message or screenshot of the issue
- Your store URL
