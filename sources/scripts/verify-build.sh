#!/bin/sh
# Rebuilds and compares the SHA-256 of the two bundles with the ones in BUILD.md
# (EXPECTED_ADMIN_SPA / EXPECTED_CHECKOUT_TOOLS below).
set -eu
cd "$(dirname "$0")/.."
EXPECTED_ADMIN_SPA=c4758f3a2e78b4304cd336855b4719418aa22fc291cae24128aff0f757feafb9
EXPECTED_CHECKOUT_TOOLS=5651b186679465e5187a28034bd4aa7bc7518062765d1b63422e5ab5de70caea
sh scripts/build.sh
got_a=$(sha256sum assets/admin-spa/admin-spa.js | cut -d' ' -f1)
got_c=$(sha256sum webmcp-bridge-checkout/dist/checkout-tools.iife.js | cut -d' ' -f1)
ok=0
[ "$got_a" = "$EXPECTED_ADMIN_SPA" ] && echo "admin-spa.js OK" || { echo "admin-spa.js DIFFERENT: $got_a"; ok=1; }
[ "$got_c" = "$EXPECTED_CHECKOUT_TOOLS" ] && echo "checkout-tools.iife.js OK" || { echo "checkout-tools.iife.js DIFFERENT: $got_c"; ok=1; }
exit $ok
