import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const originalApiKey = process.env.OPENROUTER_API_KEY;
const originalModel = process.env.OPENROUTER_MODEL;

afterEach(() => {
  vi.unstubAllGlobals();
  if (originalApiKey === undefined) {
    delete process.env.OPENROUTER_API_KEY;
  } else {
    process.env.OPENROUTER_API_KEY = originalApiKey;
  }
  if (originalModel === undefined) {
    delete process.env.OPENROUTER_MODEL;
  } else {
    process.env.OPENROUTER_MODEL = originalModel;
  }
});

function request(body: string, origin = "https://dashboard.test") {
  return new Request("https://dashboard.test/api/music/recommendations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      "x-real-ip": `music-discovery-test-${crypto.randomUUID()}`,
    },
    body,
  });
}

describe("music recommendation route", () => {
  it("rejects cross-origin calls before contacting the provider", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(request("{}", "https://other.example"));

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends only explicitly selected seeds and preferences to OpenRouter", async () => {
    process.env.OPENROUTER_API_KEY = "test-key";
    process.env.OPENROUTER_MODEL = "test/model";
    const providerBodies: Record<string, unknown>[] = [];
    vi.stubGlobal("fetch", vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      providerBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      return Response.json({
        model: "test/free-model:free",
        choices: [{
          message: {
            content: JSON.stringify({
              recommendations: Array.from({ length: 4 }, (_, index) => ({
                artist: `Artist ${index}`,
                album: `Album ${index}`,
                reason: "A distinct musical connection.",
                startWith: `Track ${index}`,
              })),
            }),
          },
        }],
      });
    }));

    const response = await POST(request(JSON.stringify({
      seeds: ["Selected artist"],
      direction: "nearby",
      request: "Warm, guitar-led records",
    })));

    expect(response.status).toBe(200);
    const messages = providerBodies[0].messages as Array<{ content: string }>;
    expect(messages[1].content).toBe(JSON.stringify({
      selectedSeeds: ["Selected artist"],
      exploration: "nearby",
      preferences: "Warm, guitar-led records",
    }));
    expect(messages[1].content).not.toContain("unselected library data");
    expect(providerBodies[0].response_format).toMatchObject({
      type: "json_schema",
      json_schema: { strict: true, name: "music_recommendations" },
    });
    expect(providerBodies[0].provider).toEqual({ require_parameters: true });
    const result = await response.json() as { recommendations: unknown[]; model: string };
    expect(result.recommendations).toHaveLength(4);
    expect(result.model).toBe("test/free-model:free");
  });
});
