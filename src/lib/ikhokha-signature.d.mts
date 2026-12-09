export type IkoPayload = Record<string, unknown>;
export function createIkoSignature(path: string, body: IkoPayload, secret: string): string;
export function verifyIkoSignature(path: string, body: IkoPayload, secret: string, signature: string | null): boolean;
export function verifyIkoWebhookSignature(callbackPath: string, payload: IkoPayload, secret: string, signature: string | null): boolean;
export function createIkoPathSignature(pathAndQuery: string, secret: string): string;
