export function payFastEncode(value: string): string;
export function createPayFastPaymentSignature(fields: Record<string, string>, passphrase: string): string;
export function isPayFastSignatureValid(received: string, expected: string): boolean;
