import "server-only";
import { isVaultUnlocked } from "@/lib/vault/session";

export async function isFinanceUnlocked(): Promise<boolean> {
  return isVaultUnlocked();
}
