# AgenticMCPStores for WooCommerce — Merchant Installation Guide

A step-by-step guide to connect your WooCommerce store to AI shopping agents.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Installation](#2-installation)
3. [Your Trusteed Account](#3-your-trusteed-account)
4. [Configure the Plugin](#4-configure-the-plugin)
5. [First Catalog Sync](#5-first-catalog-sync)
6. [Verify Everything Works](#6-verify-everything-works)
7. [Troubleshooting](#7-troubleshooting)
8. [Support](#8-support)

---

## 1. Prerequisites

Before installing, make sure your site meets these requirements:

| Requirement     | Minimum Version                  |
| --------------- | -------------------------------- |
| WordPress       | 6.8 or later                     |
| WooCommerce     | 8.0 or later                     |
| PHP             | 7.4 or later                     |
| SSL Certificate | Required (HTTPS must be enabled) |

You will also need:

- **Admin access** to your WordPress dashboard
- **At least one published product** in WooCommerce (so the sync has something to send)
- An active internet connection from your server to `api.trusteed.xyz`

### How to check your WooCommerce version

1. Go to **WooCommerce > Status** in your WordPress admin menu
2. Look for the "WC Version" field under "WordPress Environment"
3. If your version is below 8.0, update WooCommerce before proceeding

### How to check your PHP version

1. Go to **WooCommerce > Status** in your WordPress admin menu
2. Look for the "PHP Version" field under "Server Environment"
3. If your version is below 7.4, contact your hosting provider to upgrade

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

After activation, you will see a new menu item: **WooCommerce > Trusteed**.

---

## 3. Your Trusteed Account

You do **not** need an API key to start. The plugin connects with the email and password of your Trusteed account:

- **No account yet:** type the email and a password you choose, and the account is created automatically. A new password needs at least **10 characters** with upper- and lowercase letters, a number and a symbol.
- **You already have an account:** use the same email and password.
- **Your account signs in with Google:** it has no password, so the connection form cannot authenticate it (it answers "Invalid credentials").

Your store must also meet two conditions, or the connection is refused:

- It must be reachable from the internet over **HTTPS**. A local store needs a public tunnel (for example ngrok); `http://` and `localhost` addresses are rejected.
- WordPress **Settings > Permalinks** must not be set to _Plain_ (WooCommerce's REST API does not work with plain permalinks).

> **Keep your password private.** The plugin sends it once to Trusteed over HTTPS and then stores only the credentials it receives back, encrypted.

---

## 4. Configure the Plugin

1. In your WordPress admin, go to **WooCommerce > Trusteed**
2. On the **"Connect your store to Trusteed"** screen, enter your **email** and **password**

   <!-- Screenshot reference: settings-connect-form.png -->

3. Click **"Connect my store"**
4. Wait a few seconds. The page reloads and shows a **green "Connected" badge**, your plan and your store's **MCP endpoint**

   <!-- Screenshot reference: settings-connected-badge.png -->

If you see a red message instead, check the [Troubleshooting](#7-troubleshooting) section below.

### Alternative: connect with an API key

Under **"Prefer not to use a password?"** the page offers **"Connect with API key"**. Use it only to **reconnect a store that already exists** in Trusteed, with a key issued for that store. It cannot create a new store, and it does not set up the checkout-enforcement secrets that **"Connect my store"** does. A key from the _Developers_ page (`agnt_...`) is an agent key and is not accepted here.

---

## 5. First Catalog Sync

Connecting your store does **not** push your existing catalog by itself. From then on, the plugin sends a product to Trusteed through WooCommerce hooks whenever it is **created, edited or deleted**, or its **stock changes**. Each request carries catalog data (titles, descriptions, prices, images, categories, stock status) over HTTPS.

To send a catalog that already exists, see [Manual sync](#manual-sync) below.

**What gets synced:**

- Product titles, descriptions, and short descriptions
- Prices (regular and sale prices)
- Product images (URLs only, images are not uploaded)
- Categories and tags
- Stock status and quantity
- Variable products are sent as one product; their individual variations are not sent

**What does NOT get synced:**

- Customer data (names, emails, addresses)
- Order history
- Payment information
- Private or draft products

### Manual sync

The **"Sync catalog now"** button on the settings page (Trusteed for WooCommerce, version 2.5.12 or later) sends all your published products to Trusteed and tells you how many were synced; if a request fails it shows the error instead of a success message. In versions before 2.5.12 the button only refreshed the connection and reported success without sending any product: update the plugin, or use WP-CLI as shown below.

To push the whole catalog from the command line instead (for example, on a server without access to the settings page), run this from the WordPress root with WP-CLI, as an administrator:

```
wp eval 'echo json_encode( ( new Trusteed_Catalog_Sync( new Trusteed_Api_Client() ) )->sync_full_catalog() );' --user=admin
```

It prints `total_synced`, `total_created`, `total_updated` and `total_errors`. A run with `total_errors` greater than 0 means the API rejected a batch; check the PHP error log for `[amcp.catalog_sync]` lines.

---

## 6. Verify Everything Works

After the initial sync, verify that your store is properly connected:

### Check 1: Connection status

Go to **WooCommerce > Trusteed**. You should see:

- A **green "Connected" badge**
- Your **plan** and your store's **MCP endpoint**

### Check 2: Your catalog is visible to agents

Ask the MCP endpoint shown on the settings page directly (replace `<endpoint>` with it, using the `https://trusteed.xyz/<store-slug>/mcp/discovery` form):

```
curl -s -X POST <endpoint> \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_products","arguments":{"query":"a word from one of your products"}}}'
```

The response should list your products with prices and images. Zero results right after connecting is expected until the catalog has been pushed (see [Manual sync](#manual-sync)).

### Check 3: Test with an AI agent

1. Go to [claude.ai](https://claude.ai) or ChatGPT and add your store's MCP endpoint as a connector (choose **"No authentication"** for catalog browsing)
2. Ask the agent: _"Search for products in this store"_
3. The agent should return products from your catalog
4. If you have the demo store configured, you can test at `https://trusteed.xyz/demo-store`

### Check 4: Automatic sync verification

1. Go to **Products** in WooCommerce and edit any product
2. Change the price and click **Update**
3. Run the search from Check 2 again
4. The product should now show the new price, confirming the hook fired

---

## 7. Troubleshooting

### Problem 1: The connection form shows an error

**Cause and solution, by message:**

- **"Invalid credentials":** the email exists but the password does not match, or the account signs in with Google and has no password. Use the account's password, or create a separate account with a password.
- **Password rejected for a new account:** it needs at least 10 characters with upper- and lowercase letters, a number and a symbol (the form's placeholder says "Minimum 8 characters", but that is only the request check; a new account gets the stricter rule).
- **Invalid store URL:** the site must be public and use **HTTPS**; `http://` and `localhost` are refused.
- **Domain verification required:** the store was already connected with this account. Publish the token you are given at `/.well-known/amcp-verify.txt` on your site and connect again.
- **Wrong deployment:** this Trusteed installation does not host WooCommerce stores; the message names the one that does.
- **Too many attempts:** the form allows 10 attempts per 15 minutes. Wait and try again.
- **A network error:** verify your server can make outbound HTTPS requests to `api.trusteed.xyz`; some hosts block them.

### Problem 2: Product count is zero after sync

**Cause:** No published products found, or the sync failed silently.

**Solution:**

- Confirm you have at least one product with status "Published" (not Draft or Private)
- Run the [manual sync](#manual-sync) command to push the existing catalog
- Check **WooCommerce > Status > Logs** for any error messages from the plugin
- If using a caching plugin, clear your cache and try again

### Problem 3: Products are outdated after editing

**Cause:** WooCommerce hooks did not fire, or a caching layer intercepted the update.

**Solution:**

- Save the product again, or run the [manual sync](#manual-sync) command
- If you use an object caching plugin (Redis, Memcached), flush the cache
- If you use a staging/production workflow, ensure the plugin is active on the production site

### Problem 4: Plugin conflicts or white screen

**Cause:** Another plugin or theme is conflicting with AgenticMCPStores.

**Solution:**

- Deactivate all other plugins temporarily
- Activate them one by one to identify the conflict
- If the issue is with a specific plugin, contact support@trusteed.xyz with the plugin name and error details
- Check your PHP error log (`wp-content/debug.log`) for specific error messages

### Problem 5: Slow initial sync for large catalogs

**Cause:** Stores with thousands of products may take several minutes for the first sync.

**Solution:**

- The initial sync processes products in batches. Allow up to 5 minutes for stores with 1,000+ products
- Do not navigate away from the settings page during the initial sync
- If the sync times out, run the [manual sync](#manual-sync) command again
- For stores with 10,000+ products, consider running the sync during low-traffic hours

---

## 8. Support

If you need help or have questions:

- **Documentation:** [trusteed.xyz/docs](https://trusteed.xyz/docs)
- **Email:** support@trusteed.xyz
- **Response time:** Within 24 hours on business days
- **Free tier support:** Email only
- **Growth/Pro/Enterprise support:** Priority email with guaranteed SLA

When contacting support, please include:

- Your WordPress version (found in **Dashboard > Updates**)
- Your WooCommerce version (found in **WooCommerce > Status**)
- Your PHP version (found in **WooCommerce > Status > Server Environment**)
- The error message or screenshot of the issue
- Your store URL

---

_Last updated: 2026-08-17_
