# Building the plugin's JavaScript from source

The plugin ships two minified files. This folder holds the human-readable source they are built
from, and a reproducible build.

| File in the plugin | Built from |
|---|---|
| `assets/admin-spa/admin-spa.js` (admin panel) | `admin-spa/` + `merchant-contracts/` |
| `assets/js/checkout-tools.iife.js` (checkout tools) | `webmcp-bridge-checkout/` |

Licence: GPL-2.0-or-later, same as the plugin (see `LICENSE` at the repository root). Bundled
third-party code: see `THIRD-PARTY-NOTICES.md`.

## Requirements

- Node.js 22 (`.nvmrc`)
- pnpm 9.15.0 (`corepack enable` picks it from `package.json`)

## Build and check

From this folder:

```sh
sh scripts/verify-build.sh
```

It runs `pnpm install --frozen-lockfile`, builds both files and compares their SHA-256 with the
expected values. To only build: `sh scripts/build.sh`. Output:

- `assets/admin-spa/admin-spa.js`
- `webmcp-bridge-checkout/dist/checkout-tools.iife.js`

The WordPress panel build is `build:wp` in `admin-spa/package.json`
(`VITE_WP_BUILD=1 WP_EXTERNALS=1 EMBED_STABLE_FILENAME=1 VITE_TRUSTEED_API_URL=https://api.trusteed.xyz`):
React comes from WordPress core, so it is not bundled.

## Expected hashes (plugin version: 2.5.22)

| File | SHA-256 |
|---|---|
| `admin-spa.js` | `2659d50494dfd6d357420873a67f9ef9f783ba560b0f59a846378234c0a160b2` |
| `checkout-tools.iife.js` | `cb50e8c1378b46be696fbfe2d486634b27649c39617e77872300dd5e3c0e7c37` |

`admin-spa.js` embeds a fingerprint of its source (`amcp-spa-src-sha256:…`, computed by
`admin-spa/scripts/source-hash.mjs`). Changing any source file changes the bundle: the hashes above
belong to this exact source.

## What is not here

Tests, design notes and the continuous-integration scripts of the original repository are not
published. The build does not need them.
