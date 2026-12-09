import { describe, expect, it } from "vitest";
import {
  createSignedSessionValue,
  SIGNED_SESSION_MAX_AGE_SECONDS,
  verifySignedSessionValue,
} from "./signed-session";



describe("signed session values", () => {
  it("accepts valid sessions and rejects tampered or expired values", () => {
    const now = 1_800_000_000_000;
    const value = createSignedSessionValue("test-secret", now);

    expect(verifySignedSessionValue(value, "test-secret", now)).toBe(true);
    expect(verifySignedSessionValue(value, "wrong-secret", now)).toBe(false);
    expect(verifySignedSessionValue(`${now}.invalid`, "test-secret", now)).toBe(false);
    expect(
      verifySignedSessionValue(
        value,
        "test-secret",
        now + SIGNED_SESSION_MAX_AGE_SECONDS * 1000,
      ),
    ).toBe(false);
  });
});
