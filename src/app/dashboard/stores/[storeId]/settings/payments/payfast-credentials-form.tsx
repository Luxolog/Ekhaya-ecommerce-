"use client";

import { useState } from "react";
import { savePaymentCredentials } from "./actions";

const SANDBOX_TEST_CREDENTIALS = {
  merchantId: "10000100",
  merchantKey: "46f0cd694581a",
  passphrase: "jt7NOE43FZPn",
};

export default function PayFastCredentialsForm({
  storeId,
  environment,
}: {
  storeId: string;
  environment: string;
}) {
  const [selectedEnvironment, setSelectedEnvironment] = useState(environment);
  const [merchantId, setMerchantId] = useState("");
  const [merchantKey, setMerchantKey] = useState("");
  const [passphrase, setPassphrase] = useState("");

  function loadSandboxCredentials() {
    if (selectedEnvironment !== "sandbox") return;
    setMerchantId(SANDBOX_TEST_CREDENTIALS.merchantId);
    setMerchantKey(SANDBOX_TEST_CREDENTIALS.merchantKey);
    setPassphrase(SANDBOX_TEST_CREDENTIALS.passphrase);
  }

  return (
    <form action={savePaymentCredentials.bind(null, storeId)} className="shipping-settings-form">
      <input type="hidden" name="provider" value="payfast" />
      <label>
        Environment
        <select
          name="environment"
          value={selectedEnvironment}
          onChange={(event) => { const nextEnvironment = event.target.value; setSelectedEnvironment(nextEnvironment); if (nextEnvironment === "live") { setMerchantId(""); setMerchantKey(""); setPassphrase(""); } }}
        >
          <option value="sandbox">Sandbox / testing</option>
          <option value="live">Live</option>
        </select>
      </label>
      <button
        type="button"
        className="button"
        onClick={loadSandboxCredentials}
        disabled={selectedEnvironment !== "sandbox"}
      >
        Load PayFast test credentials
      </button>
      <p className="field-hint">
        Loads PayFast's published shared sandbox test credentials into this form only. Nothing is saved until you select Save below.
      </p>
      <label>
        Merchant ID
        <input name="merchant_id" value={merchantId} onChange={(event) => setMerchantId(event.target.value)} required inputMode="numeric" />
      </label>
      <label>
        Merchant key
        <input name="merchant_key" type="password" value={merchantKey} onChange={(event) => setMerchantKey(event.target.value)} required autoComplete="new-password" />
      </label>
      <label>
        Passphrase (optional for standard checkout)
        <input name="passphrase" type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} autoComplete="new-password" />
      </label>
      <p className="field-hint">
        Sandbox credentials work only with the PayFast sandbox. Never use them for live payments.
      </p>
      <button className="button button-primary">Save PayFast credentials</button>
    </form>
  );
}
