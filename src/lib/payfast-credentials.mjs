export const PAYFAST_PUBLIC_SANDBOX_MERCHANT_ID = "10000100";

export function isPayFastPublicSandboxCredentialSet(merchantId: string, merchantKey: string): boolean {
  return merchantId.trim() === PAYFAST_PUBLIC_SANDBOX_MERCHANT_ID && merchantKey.trim() === "46f0cd694581a";
}
