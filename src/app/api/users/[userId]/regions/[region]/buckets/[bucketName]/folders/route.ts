import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

// ============ CREATE FOLDER ============
export async function POST(
  req: NextRequest,
  {
    params,
  }: {
    params: Promise<{ region: string; bucketName: string }>;
  }
) {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn("[Folders API][POST] Session expired");
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Folders API][POST] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { region, bucketName } = await params;

    const base = env.SERVER_BASE_URL;
    if (!base) {
      console.error("[Folders API][POST] SERVER_BASE_URL not configured");
      return NextResponse.json(
        { error: "SERVER_BASE_URL not configured" },
        { status: 500 }
      );
    }

    const normalizedBase = base.replace(/\/$/, "");
    const url = `${normalizedBase}/api/users/${encodeURIComponent(
      session.userId
    )}/regions/${encodeURIComponent(
      region
    )}/buckets/${encodeURIComponent(bucketName)}/folders`;

    const body = await req.text();

    const upstream = await fetch(url, {
      method: "POST",
      headers: {
        "content-type":
          req.headers.get("content-type") || "application/json",
        authorization: `Bearer ${session.accessToken}`,
      },
      body,
      cache: "no-store",
    });

    const text = await upstream.text();

    if (!upstream.ok) {
      return new NextResponse(text || "Create folder failed", {
        status: upstream.status,
      });
    }

    return new NextResponse(text || JSON.stringify({ ok: true }), {
      status: 200,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Upstream create folder error";
    console.error("[Folders API][POST] Error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

// ============ DELETE FOLDER ============
export async function DELETE(
  req: NextRequest,
  {
    params,
  }: {
    params: Promise<{ region: string; bucketName: string }>;
  }
) {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn("[Folders API][DELETE] Session expired");
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Folders API][DELETE] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { region, bucketName } = await params;

    const base = env.SERVER_BASE_URL;
    if (!base) {
      console.error("[Folders API][DELETE] SERVER_BASE_URL not configured");
      return NextResponse.json(
        { error: "SERVER_BASE_URL not configured" },
        { status: 500 }
      );
    }

    const normalizedBase = base.replace(/\/$/, "");
    const queryString = req.nextUrl.search;

    const url = `${normalizedBase}/api/users/${encodeURIComponent(
      session.userId
    )}/regions/${encodeURIComponent(
      region
    )}/buckets/${encodeURIComponent(
      bucketName
    )}/folders${queryString}`;

    const body = await req.text();

    const upstream = await fetch(url, {
      method: "DELETE",
      headers: {
        "content-type":
          req.headers.get("content-type") || "application/json",
        authorization: `Bearer ${session.accessToken}`,
      },
      body,
      cache: "no-store",
    });

    const text = await upstream.text();

    if (!upstream.ok) {
      return new NextResponse(text || "Delete folder failed", {
        status: upstream.status,
      });
    }

    return new NextResponse(text || JSON.stringify({ ok: true }), {
      status: 200,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Upstream delete folder error";
    console.error("[Folders API][DELETE] Error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
