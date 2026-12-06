export function payFastUrlEncode(value: string): string;
export function payFastItnEncode(value: string): string;
export function createPayFastSignature(fields: Record<string, string>, passphrase: string): string;
export function isIPv4InCidr(ip: string, cidr: string): boolean;
export function parseUniquePayFastForm(raw: string): { params: URLSearchParams; data: Record<string, string> } | null;
