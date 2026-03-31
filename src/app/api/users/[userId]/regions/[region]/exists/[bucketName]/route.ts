import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

// ================= GET =================

// ================= GET =================

export async function GET(
  _req: NextRequest,
  context: {
    params: Promise<{
      userId: string;
      region: string;
      bucketName: string;
    }>;
  }
) {
  const params = await context.params;

  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;

  const { baseUrl, error: urlError } = getUpstreamBaseUrl();
  if (urlError) return urlError;

  if (params.userId !== session.userId) {
    return NextResponse.json(
      { error: "Forbidden", code: "USER_MISMATCH" },
      { status: 403 }
    );
  }

  const upstreamUrl = `${baseUrl}/api/users/${encodeURIComponent(
    params.userId
  )}/regions/${encodeURIComponent(
    params.region
  )}/exists/${encodeURIComponent(params.bucketName)}`;

  try {
    const res = await fetch(upstreamUrl, {
      method: "GET",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      cache: "no-store",
    });

    const body = await res.text();
    const contentType = res.headers.get("content-type") ?? "application/json";

    return new NextResponse(body || "{}", {
      status: res.status,
      headers: { "content-type": contentType },
    });
  } catch (err) {
    console.error("[Bucket Exists GET] Upstream error:", err);
    return NextResponse.json(
      { error: "Upstream fetch failed" },
      { status: 502 }
    );
  }
}
