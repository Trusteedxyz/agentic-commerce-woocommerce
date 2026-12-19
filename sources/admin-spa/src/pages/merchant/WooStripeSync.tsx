import React from "react";
import { useT } from "../../lib/i18n.js";
import WooPlatformSync from "./WooPlatformSync.js";

/** Cuenta Stripe del plugin Stripe de WooCommerce (modos `test` | `live`). */
const WooStripeSync = ({
  onDone,
  onError,
}: {
  onDone: () => void;
  onError: (msg: string) => void;
}): React.ReactElement => {
  const m = useT().merchantPaymentMethods;
  return (
    <WooPlatformSync
      route="stripe-sync"
      labels={{
        btn: m.wooStripeSyncBtn,
        hint: m.wooStripeSyncHint,
        failed: m.wooStripeSyncFailed,
        confirmActivate: {
          ask: m.wooStripeSyncConfirmAsk,
          yes: m.wooStripeSyncConfirmYes,
          cancel: m.wooStripeSyncCancel,
        },
        disconnect: {
          btn: m.wooStripeStopBtn,
          ask: m.wooStripeStopAsk,
          yes: m.wooStripeStopYes,
          cancel: m.wooStripeSyncCancel,
          failed: m.wooStripeStopFailed,
        },
        rejected: { secret_key_not_allowed: m.wooStripeSecretKeyRejected },
      }}
      formatMode={(mode) => (mode === "live" ? "live" : "test")}
      onDone={onDone}
      onError={onError}
    />
  );
};

export default WooStripeSync;
