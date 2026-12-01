import "server-only";
import { google } from "googleapis";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ objectId: string }> },
) {
  const { objectId } = await params;
  const documentId = process.env.GOOGLE_DOC_ID_MF_TOWELS?.trim();
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!documentId || !clientEmail || !privateKey) return new NextResponse("Image source unavailable.", { status: 503 });

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/documents.readonly"],
  });
  const docs = google.docs({ version: "v1", auth });
  const document = await docs.documents.get({
    documentId,
    suggestionsViewMode: "PREVIEW_WITHOUT_SUGGESTIONS",
  });
  const inlineObject = document.data.inlineObjects?.[decodeURIComponent(objectId)];
  const contentUri = inlineObject?.inlineObjectProperties?.embeddedObject?.imageProperties?.contentUri;
  if (!contentUri) return new NextResponse("Image not found.", { status: 404 });

  let imageResponse = await fetch(contentUri, { cache: "no-store" });
  if (!imageResponse.ok) {
    const accessToken = await auth.getAccessToken();
    imageResponse = await fetch(contentUri, {
      headers: accessToken.token ? { Authorization: `Bearer ${accessToken.token}` } : undefined,
      cache: "no-store",
    });
  }
  if (!imageResponse.ok) return new NextResponse("Image could not be loaded.", { status: 502 });
  const bytes = await imageResponse.arrayBuffer();
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": imageResponse.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
