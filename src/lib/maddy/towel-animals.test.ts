import { describe, expect, it } from "vitest";
import { parseTowelAnimals } from "./towel-animals";

describe("parseTowelAnimals", () => {
  it("keeps an inline image marker attached to its caption", () => {
    expect(parseTowelAnimals([
      { text: "8/10/2026: Elly the Elephant[IMG:kix.elly]" },
    ])).toEqual([
      {
        id: "towel-0",
        date: "8/10/2026",
        caption: "Elly the Elephant",
        imageObjectId: "kix.elly",
      },
    ]);
  });

  it("attaches image markers in a following paragraph to the current animal", () => {
    expect(parseTowelAnimals([
      { text: "8/10/2026: Elly the Elephant" },
      { text: "[IMG:kix.elly]" },
    ])[0].imageObjectId).toBe("kix.elly");
  });
});
