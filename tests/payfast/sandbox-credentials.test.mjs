import test from "node:test";
import assert from "node:assert/strict";
import { isPayFastPublicSandboxCredentialSet } from "../../src/lib/payfast-credentials.mjs";

test("recognizes the published PayFast sandbox test pair", () => {
  assert.equal(isPayFastPublicSandboxCredentialSet("10000100", "46f0cd694581a"), true);
});

test("does not mistake a merchant's own credentials for the public test pair", () => {
  assert.equal(isPayFastPublicSandboxCredentialSet("12345678", "merchant-secret"), false);
  assert.equal(isPayFastPublicSandboxCredentialSet("10000100", "different-secret"), false);
});
