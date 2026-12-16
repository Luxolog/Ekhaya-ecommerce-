import test from "node:test";
import assert from "node:assert/strict";
import { createPayFastPaymentSignature, isPayFastSignatureValid, payFastEncode } from "../../src/lib/payfast-signature.mjs";

// Public PayFast developer-documentation sandbox fixtures only. Never use these for live payments.
const sandbox = {
  merchant_id: "10000100",
  merchant_key: "46f0cd694581a",
  passphrase: "jt7NOE43FZPn"
};

test("encodes spaces and reserved punctuation using PayFast custom-checkout rules", () => {
  assert.equal(payFastEncode("Order #12 & more"), "Order+%2312+%26+more");
  assert.equal(payFastEncode("! ' ( ) *"), "%21+%27+%28+%29+%2A");
});

test("generates deterministic custom-checkout signature from documented sandbox fixture", () => {
  const fields = {
    merchant_id: sandbox.merchant_id,
    merchant_key: sandbox.merchant_key,
    return_url: "https://example.test/return",
    cancel_url: "https://example.test/cancel",
    notify_url: "https://example.test/itn",
    name_first: "Test",
    name_last: "Buyer",
    email_address: "buyer@example.test",
    m_payment_id: "sandbox-order-0001",
    amount: "100.00",
    item_name: "Order #12 - Ekhaya Test Store"
  };
  const first = createPayFastPaymentSignature(fields, sandbox.passphrase);
  const second = createPayFastPaymentSignature(fields, sandbox.passphrase);
  assert.match(first, /^[a-f0-9]{32}$/);
  assert.equal(first, second);
  assert.ok(isPayFastSignatureValid(first, first.toUpperCase()));
  assert.ok(!isPayFastSignatureValid(first, "00000000000000000000000000000000"));
});

test("signature changes if amount, reference, or field order changes", () => {
  const fields = { merchant_id: sandbox.merchant_id, amount: "100.00", m_payment_id: "ref-1" };
  const original = createPayFastPaymentSignature(fields, sandbox.passphrase);
  assert.notEqual(original, createPayFastPaymentSignature({ ...fields, amount: "101.00" }, sandbox.passphrase));
  assert.notEqual(original, createPayFastPaymentSignature({ ...fields, m_payment_id: "ref-2" }, sandbox.passphrase));
  assert.notEqual(original, createPayFastPaymentSignature({ amount: "100.00", merchant_id: sandbox.merchant_id, m_payment_id: "ref-1" }, sandbox.passphrase));
});

test("omits blank optional fields and includes the passphrase salt", () => {
  const fields = { merchant_id: sandbox.merchant_id, optional: "", amount: "5.00" };
  const withoutBlank = createPayFastPaymentSignature({ merchant_id: sandbox.merchant_id, amount: "5.00" }, sandbox.passphrase);
  assert.equal(createPayFastPaymentSignature(fields, sandbox.passphrase), withoutBlank);
  assert.notEqual(createPayFastPaymentSignature(fields, ""), withoutBlank);
});

test("supports PayFast custom checkout when the optional passphrase is not configured", () => {
  const fields = { merchant_id: sandbox.merchant_id, amount: "100.00", m_payment_id: "no-passphrase-1" };
  const signatureWithoutPassphrase = createPayFastPaymentSignature(fields, "");
  assert.match(signatureWithoutPassphrase, /^[a-f0-9]{32}$/);
  assert.equal(signatureWithoutPassphrase, createPayFastPaymentSignature(fields, ""));
  assert.notEqual(signatureWithoutPassphrase, createPayFastPaymentSignature(fields, sandbox.passphrase));
});
