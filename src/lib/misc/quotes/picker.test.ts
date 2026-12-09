import { describe, expect, it } from "vitest";
import { getQuoteWheelTargetRotation } from "./picker";

describe("getQuoteWheelTargetRotation", () => {
  it("aligns the selected slice with the pointer after the requested full turns", () => {
    expect(getQuoteWheelTargetRotation(0, 4, 0)).toBe(2_115);
    expect(getQuoteWheelTargetRotation(2, 4, 720, 1)).toBe(1_215);
  });

  it("requires at least one full turn", () => {
    expect(() => getQuoteWheelTargetRotation(0, 1, 0, 0)).toThrow(RangeError);
  });
});
