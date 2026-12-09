import { createHmac, timingSafeEqual } from "node:crypto";

export const SIGNED_SESSION_MAX_AGE_SECONDS = 30 * 60;

export function createSignedSessionValue(secret: string, now = Date.now()): string {
  const timestamp = String(now);
  const signature = createHmac("sha256", secret).update(timestamp).digest("base64url");
  return `${timestamp}.${signature}`;
}

export function verifySignedSessionValue(
  value: string,
  secret: string,
  now = Date.now(),
): boolean {
  const parts = value.split(".");
  if (parts.length !== 2) return false;
  const [timestampText, signature] = parts;
  const timestamp = Number(timestampText);
  if (!Number.isSafeInteger(timestamp)) return false;
  if (timestamp > now + 5 * 60 * 1000) return false;
  if (now - timestamp >= SIGNED_SESSION_MAX_AGE_SECONDS * 1000) return false;

  const expected = createHmac("sha256", secret).update(timestampText).digest("base64url");
  const providedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  return providedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(providedBuffer, expectedBuffer);
}
