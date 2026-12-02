import { describe, expect, it } from "vitest";
import { parseTvLibrary } from "./parser";

describe("parseTvLibrary", () => {
  it("uses a source service column when one is present and omits unavailable service labels", () => {
    const result = parseTvLibrary({
      Watched: [
        ["Name", "Favorite?", "With Maddy?", "Completely Finished?", "Notes", "Streaming Service"],
        ["Example Show", "Y", "N", "Y", "", "Netflix"],
      ],
      "To Watch": [["Name", "With Maddy?", "Notes"], ["Another Show", "Y", ""]],
      "Nostalgia Shows": [["Name", "Notes"]],
    });

    expect(result.watched[0].service).toBe("Netflix");
    expect(result.toWatch[0].service).toBeNull();
    expect(result.services).toEqual(["Netflix"]);
  });

  it("omits a user-identified stray URL from Survivor's note", () => {
    const result = parseTvLibrary({
      Watched: [
        ["Name", "Favorite?", "With Maddy?", "Completely Finished?", "Notes"],
        ["Survivor", "Y", "Y", "N", "https://example.com/pasted-link"],
      ],
      "To Watch": [["Name"]],
      "Nostalgia Shows": [["Name"]],
    });

    expect(result.watched[0].notes).toBeNull();
  });
});
