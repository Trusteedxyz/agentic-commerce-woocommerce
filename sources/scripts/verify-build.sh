#!/bin/sh
# Rebuilds and compares the SHA-256 of the two bundles with the ones in BUILD.md
# (EXPECTED_ADMIN_SPA / EXPECTED_CHECKOUT_TOOLS below).
set -eu
cd "$(dirname "$0")/.."
EXPECTED_ADMIN_SPA=2659d50494dfd6d357420873a67f9ef9f783ba560b0f59a846378234c0a160b2
EXPECTED_CHECKOUT_TOOLS=cb50e8c1378b46be696fbfe2d486634b27649c39617e77872300dd5e3c0e7c37
sh scripts/build.sh
got_a=$(sha256sum assets/admin-spa/admin-spa.js | cut -d' ' -f1)
got_c=$(sha256sum webmcp-bridge-checkout/dist/checkout-tools.iife.js | cut -d' ' -f1)
ok=0
[ "$got_a" = "$EXPECTED_ADMIN_SPA" ] && echo "admin-spa.js OK" || { echo "admin-spa.js DIFFERENT: $got_a"; ok=1; }
[ "$got_c" = "$EXPECTED_CHECKOUT_TOOLS" ] && echo "checkout-tools.iife.js OK" || { echo "checkout-tools.iife.js DIFFERENT: $got_c"; ok=1; }
exit $ok
