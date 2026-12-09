import test from "node:test";
import assert from "node:assert/strict";
import { createIkoSignature, createIkoPathSignature, verifyIkoSignature, verifyIkoWebhookSignature } from "../src/lib/ikhokha-signature.mjs";

const secret = "test-app-secret";
const path = "/public-api/v1/api/payment";
const body = {
  entityID: "test-app",
  amount: 8900,
  currency: "ZAR",
  externalTransactionID: "8e8f6e8d-8f4b-4f2c-9d4d-7f8a2f1b1234",
};

test("iKhokha request signatures are deterministic and verifiable", () => {
  const signature = createIkoSignature(path, body, secret);
  assert.match(signature, /^[a-f0-9]{64}$/);
  assert.equal(verifyIkoSignature(path, body, secret, signature), true);
  assert.equal(verifyIkoSignature(path, { ...body, amount: 100 }, secret, signature), false);
});

test("iKhokha webhook signature ignores the provider text field", () => {
  const callbackPath = "/api/platform-billing/ikhokha/webhook";
  const payload = { ...body, paylinkID: "PAYLINK-123", status: "SUCCESS", responseCode: "00", text: "Payment completed" };
  const signedPayload = { ...payload };
  delete signedPayload.text;
  const signature = createIkoSignature(callbackPath, signedPayload, secret);
  assert.equal(verifyIkoWebhookSignature(callbackPath, payload, secret, signature), true);
  assert.equal(verifyIkoWebhookSignature(callbackPath, { ...payload, status: "FAILED" }, secret, signature), false);
});

test("iKhokha GET status signatures cover the complete path and query string", () => {
  const pathAndQuery = "/public-api/v1/api/getStatus/external?externalReference=12345";
  const signature = createIkoPathSignature(pathAndQuery, secret);
  assert.match(signature, /^[a-f0-9]{64}$/);
  assert.notEqual(signature, createIkoPathSignature(pathAndQuery + "&changed=true", secret));
});

test("malformed signatures and missing secrets are rejected", () => {
  assert.equal(verifyIkoSignature(path, body, secret, "not-a-signature"), false);
  assert.equal(verifyIkoSignature(path, body, "", "a".repeat(64)), false);
});
