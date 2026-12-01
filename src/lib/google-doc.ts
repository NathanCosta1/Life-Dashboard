import "server-only";
import { google } from "googleapis";
import { unstable_cache } from "next/cache";

export type DocumentBlock = { style: string | null; text: string };

export function loadGoogleDocument(environmentVariable: string, cacheKey: string, revalidate = 60 * 60) {
  return unstable_cache(async () => {
    const documentId = process.env[environmentVariable]?.trim();
    if (!documentId) throw new Error(`Missing ${environmentVariable}.`);
    const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
    const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n");
    if (!clientEmail || !privateKey) throw new Error("Missing Google service-account credentials.");
    const auth = new google.auth.JWT({
      email: clientEmail,
      key: privateKey,
      scopes: ["https://www.googleapis.com/auth/documents.readonly"],
    });
    const docs = google.docs({ version: "v1", auth });
    const response = await docs.documents.get({
      documentId,
      suggestionsViewMode: "PREVIEW_WITHOUT_SUGGESTIONS",
    });
    const blocks: DocumentBlock[] = [];
    for (const element of response.data.body?.content ?? []) {
      const paragraph = element.paragraph as {
        paragraphStyle?: { namedStyleType?: string };
        elements?: Array<Record<string, unknown>>;
      } | undefined;
      const text = (paragraph?.elements ?? [])
        .map((item) => {
          const textRun = item.textRun as { content?: string } | undefined;
          if (textRun?.content) return textRun.content;
          const inlineObject = item.inlineObjectElement as { inlineObjectId?: string } | undefined;
          return inlineObject?.inlineObjectId ? `[IMG:${inlineObject.inlineObjectId}]` : "";
        })
        .join("")
        .replace(/\r/g, "")
        .replace(/\s+$/g, "");
      if (text.trim()) blocks.push({
        style: paragraph?.paragraphStyle?.namedStyleType ?? null,
        text,
      });
    }
    return { title: response.data.title ?? null, blocks };
  }, [cacheKey], { revalidate, tags: ["google-docs", cacheKey] });
}
