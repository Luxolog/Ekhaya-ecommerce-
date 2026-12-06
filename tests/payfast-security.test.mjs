import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  createPayFastSignature,
  isIPv4InCidr,
  parseUniquePayFastForm,
  payFastItnEncode,
  payFastUrlEncode,
} from "../src/lib/payfast-security.mjs";

test("PayFast custom form encoding uses plus for spaces and uppercase escapes", () => {
  assert.equal(payFastUrlEncode("A B!()*'"), "A+B%21%28%29%2A%27");
  assert.equal(payFastItnEncode("A B!"), "A+B%21");
});

test("PayFast signature follows submitted field order and appends passphrase", () => {
  const fields = { merchant_id: "10000100", item_name: "Test product", amount: "10.00" };
  const expectedString = "merchant_id=10000100&item_name=Test+product&amount=10.00&passphrase=secret";
  const expected = createHash("md5").update(expectedString).digest("hex");
  assert.equal(createPayFastSignature(fields, "secret"), expected);
});

test("PayFast ITN form parser accepts unique bounded fields", () => {
  const parsed = parseUniquePayFastForm("m_payment_id=abc&payment_status=COMPLETE&amount_gross=10.00");
  assert.ok(parsed);
  assert.equal(parsed.data.payment_status, "COMPLETE");
  assert.equal(parsed.params.get("m_payment_id"), "abc");
});

test("PayFast ITN form parser rejects duplicate, empty and oversized fields", () => {
  assert.equal(parseUniquePayFastForm("a=1&a=2"), null);
  assert.equal(parseUniquePayFastForm("=value"), null);
  assert.equal(parseUniquePayFastForm(`a=${"x".repeat(4097)}`), null);
  assert.equal(parseUniquePayFastForm(Array.from({ length: 41 }, (_, i) => `k${i}=v`).join("&")), null);
});

test("PayFast IPv4 CIDR matcher handles boundaries and invalid addresses", () => {
  assert.equal(isIPv4InCidr("197.97.145.144", "197.97.145.144/28"), true);
  assert.equal(isIPv4InCidr("197.97.145.159", "197.97.145.144/28"), true);
  assert.equal(isIPv4InCidr("197.97.145.160", "197.97.145.144/28"), false);
  assert.equal(isIPv4InCidr("999.1.1.1", "197.97.145.144/28"), false);
  assert.equal(isIPv4InCidr("127.0.0.1", "127.0.0.1/33"), false);
});
