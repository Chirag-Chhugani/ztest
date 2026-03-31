import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn("[Delete SubUser API] Session expired");
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED", ok: false },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Delete SubUser API] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION", ok: false },
        { status: 401 }
      );
    }

    const base = env.SERVER_BASE_URL;
    if (!base) {
      console.error("[Delete SubUser API] SERVER_BASE_URL not configured");
      return NextResponse.json(
        { error: "SERVER_BASE_URL not configured", ok: false },
        { status: 500 }
      );
    }

    const { userName } = (await req.json().catch(() => ({}))) as {
      userName?: string;
    };

    if (!userName) {
      return NextResponse.json(
        { error: "Missing userName", ok: false },
        { status: 400 }
      );
    }

    const normalizedBase = base.replace(/\/$/, "");
    const url = `${normalizedBase}/api/delete/${encodeURIComponent(
      session.userId
    )}`;

    const upstream = await fetch(url, {
      method: "DELETE",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${session.accessToken}`,
      },
      body: JSON.stringify({ userName }),
      cache: "no-store",
    });

    const text = await upstream.text();

    return new NextResponse(text, {
      status: upstream.status,
      headers: { "content-type": "application/json" },
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Upstream delete subuser error";

    console.error("[Delete SubUser API] Error:", message);

    return NextResponse.json(
      { error: message, ok: false },
      { status: 502 }
    );
  }
}
