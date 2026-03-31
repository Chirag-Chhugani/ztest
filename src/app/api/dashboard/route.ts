import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn("[Dashboard API] Session expired");
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Dashboard API] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const base = env.SERVER_BASE_URL;
    if (!base) {
      console.error("[Dashboard API] SERVER_BASE_URL not configured");
      return NextResponse.json(
        { error: "SERVER_BASE_URL not configured" },
        { status: 500 }
      );
    }

    const origin = base.replace(/\/$/, "");
    const upstreamUrl = `${origin}/api/dashboard/${encodeURIComponent(
      session.userId
    )}`;

    const upstreamRes = await fetch(upstreamUrl, {
      headers: {
        authorization: `Bearer ${session.accessToken}`,
      },
      cache: "no-store",
    });

    const text = await upstreamRes.text();

    if (!upstreamRes.ok) {
      return new NextResponse(text || "Upstream error", {
        status: upstreamRes.status,
      });
    }

    return new NextResponse(text, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Upstream fetch failed";

    console.error("[Dashboard API] Error:", message);

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
