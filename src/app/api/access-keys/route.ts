import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

// ============ GET: List Access Keys ============

// ============ GET: List Access Keys ============

export async function GET(): Promise<NextResponse> {
  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;

  const { baseUrl, error: urlError } = getUpstreamBaseUrl();
  if (urlError) return urlError;

  const url = `${baseUrl}/api/users/${encodeURIComponent(session!.userId)}`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        authorization: `Bearer ${session!.accessToken}`,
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
    console.error("[AccessKeys GET] Error:", error);
    return NextResponse.json(
      { error: "Upstream fetch failed" },
      { status: 502 }
    );
  }
}

// ============ POST: Create Access Key ============

export async function POST(req: NextRequest): Promise<NextResponse> {
  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;

  const { baseUrl, error: urlError } = getUpstreamBaseUrl();
  if (urlError) return urlError;

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const url = `${baseUrl}/api/users/createaccess/${encodeURIComponent(
    session!.userId
  )}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${session!.accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const text = await res.text();
    const contentType = res.headers.get("content-type") || "application/json";

    return new NextResponse(text || "{}", {
      status: res.status,
      headers: { "content-type": contentType },
    });
  } catch (error) {
    console.error("[AccessKeys POST] Error:", error);
    return NextResponse.json(
      { error: "Upstream create access key failed" },
      { status: 502 }
    );
  }
}
