import React from "react";
import { useT } from "../../lib/i18n.js";
import WooPlatformSync from "./WooPlatformSync.js";

/** Cuenta PayPal de WooCommerce PayPal Payments (modos `sandbox` | `production`). */
const WooPayPalSync = ({
  onDone,
  onError,
}: {
  onDone: () => void;
  onError: (msg: string) => void;
}): React.ReactElement => {
  const m = useT().merchantPaymentMethods;
  const g = window as unknown as {
    __AMCP_CONFIG__?: { restRoot?: string; nonce?: string };
  };
  // WordPress manda si hay su config; si no, el transporte es el de PrestaShop.
  const isWp = Boolean(g.__AMCP_CONFIG__?.restRoot && g.__AMCP_CONFIG__.nonce);
  return (
    <WooPlatformSync
      route="paypal-sync"
      labels={{
        btn: isWp ? m.wooPaypalSyncBtn : m.psPaypalSyncBtn,
        hint: isWp ? m.wooPaypalSyncHint : m.psPaypalSyncHint,
        failed: m.wooPaypalSyncFailed,
      }}
      formatMode={(mode) => (mode === "sandbox" ? "sandbox" : "live")}
      onDone={onDone}
      onError={onError}
    />
  );
};

export default WooPayPalSync;
