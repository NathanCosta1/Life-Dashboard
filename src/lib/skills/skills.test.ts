import { describe, expect, it } from "vitest";
import { getProgressDetail } from "./parser";

describe("getProgressDetail", () => {
  it("does not mistake the next quest heading for a progress description", () => {
    expect(getProgressDetail([
      { text: "Front Split:" },
      { text: "US Presidents (Faces, Order, Party):" },
      { text: "A memorization challenge." },
    ], 0)).toBeNull();
  });

  it("keeps a following prose detail", () => {
    expect(getProgressDetail([
      { text: "Front Split:" },
      { text: "Practice 10 minutes each day." },
    ], 0)).toBe("Practice 10 minutes each day.");
  });
});
