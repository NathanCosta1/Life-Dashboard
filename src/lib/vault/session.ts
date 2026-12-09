import "server-only";
import { cookies } from "next/headers";
import {
  createSignedSessionValue,
  verifySignedSessionValue,
} from "@/lib/auth/signed-session";

export const VAULT_COOKIE = "vault-session";

export function createVaultSessionValue(secret: string): string {
  return createSignedSessionValue(secret);
}

export async function isVaultUnlocked(): Promise<boolean> {
  const cookieStore = await cookies();
  const secret = process.env.SECRET_VAULT_SESSION_SECRET;
  const value = cookieStore.get(VAULT_COOKIE)?.value;
  return Boolean(secret && value && verifySignedSessionValue(value, secret));
}
