"use server";

import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { createVaultSessionValue, VAULT_COOKIE } from "@/lib/vault/session";

function verifyCode(code: string, expected: string): boolean {
  const provided = Buffer.from(code);
  const target = Buffer.from(expected);
  return provided.length === target.length && timingSafeEqual(provided, target);
}

export async function unlockVault(
  code: string,
): Promise<{ ok: boolean; configured: boolean }> {
  const expected = process.env.SECRET_VAULT_PIN;
  const sessionSecret = process.env.SECRET_VAULT_SESSION_SECRET;
  if (!expected || !/^\d{4}$/.test(expected) || !sessionSecret) {
    return { ok: false, configured: false };
  }
  if (!/^\d{4}$/.test(code) || !verifyCode(code, expected)) {
    return { ok: false, configured: true };
  }

  const cookieStore = await cookies();
  cookieStore.set(VAULT_COOKIE, createVaultSessionValue(sessionSecret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 30 * 60,
  });
  return { ok: true, configured: true };
}

export async function lockVault(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(VAULT_COOKIE);
}
