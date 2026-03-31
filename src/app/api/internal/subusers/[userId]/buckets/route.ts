import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";

export const runtime = "nodejs";

// ============ GET: Subuser Access Rules (All Buckets) ============

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
): Promise<NextResponse> {
  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;

  const { baseUrl, error: urlError } = getUpstreamBaseUrl();
  if (urlError) return urlError;

  const { userId: pathUserId } = await params;

  const url = `${baseUrl}/api/subusers/${encodeURIComponent(pathUserId)}/buckets`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      cache: "no-store",
    });

    const text = await res.text();
    const contentType = res.headers.get("content-type") || "application/json";

    return new NextResponse(text || "{}", {
      status: res.status,
      headers: { "content-type": contentType },
    });
  } catch (error) {
    console.error("[Subuser Access GET] Error:", error);
    return NextResponse.json(
      { error: "Upstream fetch failed" },
      { status: 502 }
    );
  }
}