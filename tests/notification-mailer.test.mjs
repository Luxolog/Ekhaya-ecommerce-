import test from "node:test";
import assert from "node:assert/strict";
import { resolveNotificationMailer } from "../src/lib/notification-mailer.mjs";
const platformEnv = {
  DEPLOYMENT_SMTP_HOST: "smtp.ekhaya.test",
  DEPLOYMENT_SMTP_PORT: "465",
  DEPLOYMENT_SMTP_USER: "mailer@ekhaya.test",
  DEPLOYMENT_SMTP_PASSWORD: "platform-secret",
};
const verifiedStoreConfig = {
  connection_status: "verified", host: "smtp.mystore.test", port: 587,
  secure_mode: "starttls", username: "orders@mystore.test",
  from_name: "My Store", from_email: "orders@mystore.test",
  reply_to: "support@mystore.test",
};
test("verified store SMTP takes precedence over the platform mailer", () => {
  const mailer = resolveNotificationMailer({storeConfig:verifiedStoreConfig,decryptedPassword:"store-secret",env:platformEnv});
  assert.equal(mailer?.source,"store");
  assert.equal(mailer?.host,"smtp.mystore.test");
  assert.equal(mailer?.requireTLS,true);
  assert.equal(mailer?.password,"store-secret");
  assert.equal(mailer?.replyTo,"support@mystore.test");
});
test("missing store SMTP falls back to the existing Ekhaya Technologies mailer", () => {
  const mailer = resolveNotificationMailer({env:platformEnv});
  assert.equal(mailer?.source,"platform");
  assert.equal(mailer?.host,"smtp.ekhaya.test");
  assert.equal(mailer?.from.address,"hello@ekhayatech.co.za");
  assert.equal(mailer?.from.name,"Ekhaya Hub | Ekhaya Technologies");
  assert.equal(mailer?.secure,true);
});
test("unverified or undecryptable store SMTP falls back to platform SMTP", () => {
  const mailer = resolveNotificationMailer({
    storeConfig:{...verifiedStoreConfig,connection_status:"pending"},decryptedPassword:null,
    env:{...platformEnv,DEPLOYMENT_SMTP_PORT:"587"},
  });
  assert.equal(mailer?.source,"platform");
  assert.equal(mailer?.secure,false);
  assert.equal(mailer?.requireTLS,true);
});
test("returns null only when neither store nor platform SMTP is usable", () => {
  assert.equal(resolveNotificationMailer({env:{}}),null);
  assert.equal(resolveNotificationMailer({storeConfig:verifiedStoreConfig,decryptedPassword:null,env:{}}),null);
});
