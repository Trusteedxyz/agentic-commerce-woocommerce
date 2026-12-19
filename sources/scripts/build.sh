#!/bin/sh
# Rebuilds the two bundles shipped in the plugin from this source tree.
# Needs Node 22 (see .nvmrc) and pnpm 9.15.0. Run from the sources/ folder.
set -eu
cd "$(dirname "$0")/.."
pnpm install --frozen-lockfile
pnpm --filter @agenticmcpstores/merchant-contracts build
pnpm --filter @trusteed/wp-admin-spa build:wp
pnpm --filter @trusteed/checkout-tools-build build
# Results:
#   admin-spa/../assets/admin-spa/admin-spa.js  
#   webmcp-bridge-checkout/dist/checkout-tools.iife.js
