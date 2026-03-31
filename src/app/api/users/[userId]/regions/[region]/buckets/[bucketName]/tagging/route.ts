import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type TagData = {
  Key: string;
  Value: string;
};

export async function GET(
  req: NextRequest,
  {
    params,
  }: {
    params: Promise<{ region: string; bucketName: string }>;
  }
) {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: Handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn(
        "[Bucket Tags API][GET] Session has refresh token error"
      );
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Bucket Tags API][GET] Invalid session");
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
    )}/tagging`;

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
      console.error("[Bucket Tags API][GET] Backend error:", text);
      return new NextResponse(text || "Failed to fetch bucket tags", {
        status: upstreamRes.status,
      });
    }

    const data = JSON.parse(text || "{}");

    // ✅ No tags is NOT an error
    if (data.ok === false && data.code === "NoSuchTagSet") {
      return NextResponse.json({ tags: [] });
    }

    return NextResponse.json({ tags: data.tags || [] });
  } catch (err: unknown) {
    console.error("[Bucket Tags API][GET] Error:", err);
    const message =
      err instanceof Error ? err.message : "Upstream tags error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function PUT(
  req: NextRequest,
  {
    params,
  }: {
    params: Promise<{ region: string; bucketName: string }>;
  }
) {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: Handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn(
        "[Bucket Tags API][PUT] Session has refresh token error"
      );
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Bucket Tags API][PUT] Invalid session");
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
    )}/tagging`;

    const body = await req.json();
    const { tags } = body as { tags: TagData[] };

    if (!Array.isArray(tags)) {
      return NextResponse.json(
        { message: "Invalid tags format" },
        { status: 400 }
      );
    }

    const upstreamRes = await fetch(url, {
      method: "PUT",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ tags }),
      cache: "no-store",
    });

    const text = await upstreamRes.text();

    if (!upstreamRes.ok) {
      console.error("[Bucket Tags API][PUT] Backend error:", text);
      return new NextResponse(text || "Failed to update bucket tags", {
        status: upstreamRes.status,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    console.error("[Bucket Tags API][PUT] Error:", err);
    const message =
      err instanceof Error ? err.message : "Upstream tags error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
