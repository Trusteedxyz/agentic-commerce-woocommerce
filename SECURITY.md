# Security Policy

## Reporting a vulnerability

Please report suspected vulnerabilities **privately**, by email to **github@trusteed.xyz**. Do not open a public
issue, pull request or discussion for a vulnerability.

A useful report includes:

- the plugin version (or commit) and your WordPress and WooCommerce versions;
- what the problem is and the impact you see;
- steps or a proof of concept that reproduce it.

If you would like to be credited, tell us how you want your name to appear. Reporters who ask for it are
acknowledged below.

## Scope

This policy covers the code in this repository: the WooCommerce plugin, including the signed REST routes it exposes
and the checkout enforcement it performs. Reports about the hosted Trusteed service (`trusteed.xyz`) can be sent to
the same address.

Please do not run tests against stores you do not own or administer.

## Supported versions

Fixes are made on `main` and shipped in the next release. We do not maintain older release lines, so please update to
the latest release before reporting.

## Acknowledgements

We thank MD Rabbi Hossain ([LinkedIn](https://www.linkedin.com/in/csrrabbi/) · [X](https://x.com/csrrabbi)) for a responsible disclosure report about our identity provider, auth.trusteed.xyz. The issue was in the Trusteed platform, not in this plugin, and has been addressed.
