import { createHash } from "node:crypto";
import {
  buildMusicRecommendationPrompt,
  extractMusicRecommendations,
  musicRecommendationResponseFormat,
  musicRecommendationSystemPrompt,
  parseMusicRecommendationInput,
} from "@/lib/music/discovery";
import { allowMusicRecommendationRequest } from "@/lib/music/rate-limit";

export const runtime = "nodejs";

const maxRequestBytes = 4_096;
const responseHeaders = { "Cache-Control": "no-store" };

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: responseHeaders });
}

function clientKey(request: Request): string {
  const directAddress = request.headers.get("x-real-ip");
  const forwardedAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = directAddress || forwardedAddress || "unknown";
  return createHash("sha256").update(address).digest("hex");
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return jsonError("Request origin is not allowed.", 403);
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxRequestBytes) {
    return jsonError("Recommendation request is too large.", 413);
  }

  const bodyText = await request.text();
  if (new TextEncoder().encode(bodyText).byteLength > maxRequestBytes) {
    return jsonError("Recommendation request is too large.", 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }

  const input = parseMusicRecommendationInput(body);
  if (!input) {
    return jsonError("Choose one to five seeds and provide valid preferences.", 400);
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL;
  if (!apiKey || !model) {
    return jsonError("AI recommendations are not configured on the server.", 503);
  }
  if (!allowMusicRecommendationRequest(clientKey(request))) {
    return jsonError("You have reached the recommendation limit. Try again after it resets.", 429);
  }

  let upstream: Response;
  try {
    upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: musicRecommendationSystemPrompt },
          { role: "user", content: buildMusicRecommendationPrompt(input) },
        ],
        response_format: musicRecommendationResponseFormat,
        provider: { require_parameters: true },
        max_tokens: 1_200,
        temperature: 0.75,
      }),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return jsonError("The recommendation request timed out. Please try again.", 504);
    }
    return jsonError("The recommendation service could not be reached. Please try again.", 502);
  }

  if (!upstream.ok) {
    return jsonError("The recommendation provider returned an error. Please try again later.", 502);
  }

  let responseBody: unknown;
  try {
    responseBody = await upstream.json();
  } catch {
    return jsonError("The recommendation provider returned an unreadable response.", 502);
  }

  const recommendations = extractMusicRecommendations(responseBody);
  if (!recommendations) {
    return jsonError("The recommendation provider returned no usable records. Please try again.", 502);
  }

  const providerModel =
    responseBody && typeof responseBody === "object" && "model" in responseBody &&
    typeof responseBody.model === "string"
      ? responseBody.model.slice(0, 120)
      : model;
  return Response.json({ recommendations, model: providerModel }, { headers: responseHeaders });
}
