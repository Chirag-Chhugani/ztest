import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";

export const runtime = "nodejs";

// ============ GET: List Subusers (with optional filters) ============

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
): Promise<NextResponse> {
  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;

  const { baseUrl, error: urlError } = getUpstreamBaseUrl();
  if (urlError) return urlError;

  await params; // userId param consumed but not needed — session.userId is the parent

  // ---- Forward query params safely ----
  const searchParams = req.nextUrl.searchParams;
  const status = searchParams.get("status");

  const query = new URLSearchParams();
  if (status) {
    query.set("status", status);
  }

  const queryString = query.toString();
  const url = `${baseUrl}/api/subusers/parent/${encodeURIComponent(session.userId)}${queryString ? `?${queryString}` : ""
    }`;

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

    return new NextResponse(text || "[]", {
      status: res.status,
      headers: { "content-type": contentType },
    });
  } catch (error) {
    console.error("[Subusers GET] Error:", error);
    return NextResponse.json(
      { error: "Upstream fetch failed" },
      { status: 502 }
    );
  }
}
