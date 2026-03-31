import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  {
    params,
  }: {
    params: Promise<{ region: string; bucketName: string }>;
  }
) {
  const session = await getSession();

  // ✅ CRITICAL FIX: Handle refresh token failure FIRST
  if (session?.error === "RefreshAccessTokenError") {
    console.warn(
      "[Bucket Stats API] Session has refresh token error"
    );
    return NextResponse.json(
      { error: "Session expired", code: "SESSION_EXPIRED" },
      { status: 401 }
    );
  }

  // ✅ Standard session validation
  if (!isValidSession(session)) {
    console.warn("[Bucket Stats API] Invalid session");
    return NextResponse.json(
      { error: "Unauthorized", code: "INVALID_SESSION" },
      { status: 401 }
    );
  }

  const { region, bucketName } = await params;

  const base = env.SERVER_BASE_URL;
  if (!base) {
    return NextResponse.json(
      { error: "SERVER_BASE_URL is not configured on the server" },
      { status: 500 }
    );
  }

  const normalizedBase = base.replace(/\/$/, "");
  const url = `${normalizedBase}/api/users/${encodeURIComponent(
    session.userId
  )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
    bucketName
  )}/stats`;

  try {
    const upstreamRes = await fetch(url, {
      method: "GET",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      cache: "no-store",
    });

    const text = await upstreamRes.text();

    if (!upstreamRes.ok) {
      return new NextResponse(
        text || "Failed to fetch bucket stats",
        { status: upstreamRes.status }
      );
    }

    return new NextResponse(text || "{}", { status: 200 });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Upstream stats error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
