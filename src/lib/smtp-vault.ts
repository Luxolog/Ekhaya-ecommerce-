import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
function key(){const raw=process.env.MERCHANT_SMTP_ENCRYPTION_KEY;if(!raw||!/^[a-fA-F0-9]{64}$/.test(raw))throw new Error("Set MERCHANT_SMTP_ENCRYPTION_KEY to a 32-byte hex key.");return Buffer.from(raw,"hex");}
export function encryptSmtpPassword(password:string){const iv=randomBytes(12);const c=createCipheriv("aes-256-gcm",key(),iv);const data=Buffer.concat([c.update(password,"utf8"),c.final()]);return {password_ciphertext:data.toString("base64"),password_iv:iv.toString("base64"),password_auth_tag:c.getAuthTag().toString("base64")};}
export function decryptSmtpPassword(r:{password_ciphertext:string;password_iv:string;password_auth_tag:string}){const d=createDecipheriv("aes-256-gcm",key(),Buffer.from(r.password_iv,"base64"));d.setAuthTag(Buffer.from(r.password_auth_tag,"base64"));return Buffer.concat([d.update(Buffer.from(r.password_ciphertext,"base64")),d.final()]).toString("utf8");}
