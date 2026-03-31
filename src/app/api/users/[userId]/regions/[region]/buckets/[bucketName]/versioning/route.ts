import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function PUT(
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
      "[Bucket Versioning API] Session has refresh token error, returning 401"
    );
    return NextResponse.json(
      { error: "Session expired", code: "SESSION_EXPIRED" },
      { status: 401 }
    );
  }

  // ✅ Standard session validation
  if (!isValidSession(session)) {
    console.warn(
      "[Bucket Versioning API] Invalid session, returning 401"
    );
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
  )}/regions/${encodeURIComponent(
    region
  )}/buckets/${encodeURIComponent(bucketName)}/versioning`;

  try {
    const body = await req.json();
    const status = body?.status;

    // Only these TWO are accepted by the upstream API
    const validStatuses = ["Enabled", "Suspended"] as const;

    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        {
          error: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
        },
        { status: 400 }
      );
    }

    const upstreamRes = await fetch(url, {
      method: "PUT",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ status }),
      cache: "no-store",
    });

    const text = await upstreamRes.text();

    if (!upstreamRes.ok) {
      return new NextResponse(
        text || "Failed to update versioning status",
        { status: upstreamRes.status }
      );
    }

    return new NextResponse(text || `{}`, { status: 200 });

  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Upstream versioning error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
